const express = require('express');
const rateLimit = require('express-rate-limit');
const Admin = require('../models/Admin');
const Profile = require('../models/Profile');
const { verifyPassword, hashPassword } = require('../utils/password');
const {
  generateEmailOtp,
  hashOtp,
  maskEmail,
  sendOtpEmail,
  verifyOtpHash,
} = require('../utils/mailer');
const {
  clearLegacyAdminCookie,
  createAdminSession,
  destroyAdminSession,
  requireAdminAuth,
  requirePending2fa,
  setAdminSessionCookie,
  signPending2faToken,
} = require('../middleware/auth');
const {
  loginSchema,
  resendOtpSchema,
  validateBody,
  verify2faSchema,
} = require('../middleware/validate');

const router = express.Router();

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_OTP_ATTEMPTS = 5;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait a few minutes and try again.' },
});

async function issueAndSendEmailOtp(admin, req) {
  const otp = generateEmailOtp();
  admin.emailOtpHash = hashOtp(otp);
  admin.emailOtpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  admin.emailOtpAttempts = 0;
  admin.emailOtpSentAt = new Date();
  await admin.save();

  const profile = await Profile.findOne().sort({ createdAt: 1 }).lean();
  const delivery = await sendOtpEmail(admin.email, otp, {
    brandName: profile?.name ? `${profile.name} Admin` : 'Portfolio Admin',
    recipientName: profile?.name || 'Admin',
    brandInitials: profile?.brandInitials || '',
    userAgent: req?.headers?.['user-agent'] || '',
    ip: req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req?.ip || '',
  });
  return {
    maskedEmail: maskEmail(admin.email),
    deliveredVia: delivery.deliveredVia,
    expiresInSeconds: OTP_TTL_MS / 1000,
  };
}

// Step 1: Email + Password -> sends 6-digit OTP to Admin Email
router.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validated;
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) return res.status(401).json({ error: 'Invalid credentials.' });

    const { valid: passwordMatches, needsRehash } = await verifyPassword(admin.passwordHash, password);
    if (!passwordMatches) return res.status(401).json({ error: 'Invalid credentials.' });

    // Transparently upgrade legacy bcrypt hashes to Argon2id on successful sign-in
    if (needsRehash) {
      admin.passwordHash = await hashPassword(password);
      await admin.save();
    }

    clearLegacyAdminCookie(res);

    const otpMeta = await issueAndSendEmailOtp(admin, req);
    const tempToken = signPending2faToken(admin.email);

    return res.json({
      requiresTwoFactor: true,
      tempToken,
      maskedEmail: otpMeta.maskedEmail,
      deliveredVia: otpMeta.deliveredVia,
      expiresInSeconds: otpMeta.expiresInSeconds,
    });
  } catch (err) {
    return next(err);
  }
});

// Resend Email OTP (30s cooldown)
router.post('/resend-otp', authLimiter, validateBody(resendOtpSchema), requirePending2fa, async (req, res, next) => {
  try {
    const admin = await Admin.findOne({ email: req.pendingAdminEmail.toLowerCase() });
    if (!admin) return res.status(401).json({ error: 'Account not found.' });

    if (admin.emailOtpSentAt) {
      const elapsed = Date.now() - admin.emailOtpSentAt.getTime();
      if (elapsed < RESEND_COOLDOWN_MS) {
        const waitSec = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({ error: `Please wait ${waitSec}s before requesting a new code.` });
      }
    }

    const otpMeta = await issueAndSendEmailOtp(admin, req);
    return res.json({
      message: otpMeta.deliveredVia === 'email'
        ? `A new 6-digit code was sent to ${otpMeta.maskedEmail}.`
        : 'A new 6-digit code was generated (check your backend terminal until SMTP is configured).',
      ...otpMeta,
    });
  } catch (err) {
    return next(err);
  }
});

// Step 2: Verify 6-digit Email OTP -> returns Bearer JWT stored ONLY in tab sessionStorage
router.post('/verify-2fa', authLimiter, validateBody(verify2faSchema), requirePending2fa, async (req, res, next) => {
  try {
    const { code } = req.validated;
    const admin = await Admin.findOne({ email: req.pendingAdminEmail.toLowerCase() });
    if (!admin) return res.status(401).json({ error: 'Account not found.' });

    if (!admin.emailOtpHash || !admin.emailOtpExpiresAt) {
      return res.status(401).json({ error: 'No active verification code. Please sign in again.' });
    }

    if (admin.emailOtpExpiresAt.getTime() < Date.now()) {
      admin.emailOtpHash = '';
      admin.emailOtpExpiresAt = null;
      admin.emailOtpAttempts = 0;
      await admin.save();
      return res.status(401).json({ error: 'Code expired. Click Resend Code or sign in again.' });
    }

    if (admin.emailOtpAttempts >= MAX_OTP_ATTEMPTS) {
      admin.emailOtpHash = '';
      admin.emailOtpExpiresAt = null;
      await admin.save();
      return res.status(429).json({ error: 'Too many wrong attempts. Please sign in again for a fresh code.' });
    }

    if (!verifyOtpHash(admin.emailOtpHash, code)) {
      admin.emailOtpAttempts += 1;
      await admin.save();
      const left = Math.max(0, MAX_OTP_ATTEMPTS - admin.emailOtpAttempts);
      return res.status(401).json({ error: `Invalid 6-digit code. ${left} attempt(s) remaining.` });
    }

    // One-time use: clear OTP immediately
    admin.emailOtpHash = '';
    admin.emailOtpExpiresAt = null;
    admin.emailOtpAttempts = 0;
    admin.twoFactorEnabled = true;
    admin.lastLoginAt = new Date();
    await admin.save();

    clearLegacyAdminCookie(res);
    const { token, session, role } = await createAdminSession(admin, req);
    setAdminSessionCookie(res, token);

    return res.json({
      authenticated: true,
      token,
      admin: {
        email: admin.email,
        role,
        twoFactorEnabled: true,
        lastLoginAt: admin.lastLoginAt,
        session: {
          idPrefix: session.sessionPrefix,
          createdAt: session.createdAt,
          lastActivityAt: session.lastActivityAt,
          expiresAt: session.expiresAt,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAdminAuth, async (req, res, next) => {
  try {
    const admin = await Admin.findOne({ email: req.adminUser.sub.toLowerCase() });
    if (!admin) return res.status(401).json({ error: 'Admin account not found.' });
    return res.json({
      authenticated: true,
      admin: {
        email: admin.email,
        role: admin.role || 'admin',
        twoFactorEnabled: true,
        lastLoginAt: admin.lastLoginAt,
        session: req.adminSession
          ? {
              idPrefix: req.adminSession.sessionPrefix,
              createdAt: req.adminSession.createdAt,
              lastActivityAt: req.adminSession.lastActivityAt,
              expiresAt: req.adminSession.expiresAt,
            }
          : null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', async (req, res) => {
  await destroyAdminSession(req);
  clearLegacyAdminCookie(res);
  res.json({ ok: true });
});

module.exports = router;
