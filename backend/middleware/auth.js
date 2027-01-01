const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const AdminSession = require('../models/AdminSession');
const { ROLES } = require('./rbac');

const ADMIN_COOKIE_NAME = 'pf_admin_token';
const SESSION_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours max lifetime
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 min idle timeout

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  return process.env.JWT_SECRET;
}

function hashSessionId(sid) {
  return crypto.createHash('sha256').update(String(sid)).digest('hex');
}

function signPending2faToken(email) {
  return jwt.sign({ sub: email, scope: '2fa_pending' }, getJwtSecret(), { expiresIn: '5m' });
}

function getSecureCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    path: '/',
  };
}

function setAdminSessionCookie(res, token) {
  // No maxAge => session cookie clears when browser closes
  res.cookie(ADMIN_COOKIE_NAME, token, getSecureCookieOptions());
}

// Creates a server-side session document in MongoDB (adminsessions collection)
async function createAdminSession(admin, req) {
  const sid = crypto.randomBytes(32).toString('hex');
  const sessionHash = hashSessionId(sid);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_MS);
  const role = ROLES.includes(admin.role) ? admin.role : 'admin';

  const sessionDoc = await AdminSession.create({
    sessionHash,
    sessionPrefix: sid.slice(0, 8),
    adminId: admin._id,
    email: admin.email,
    userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 180),
    lastActivityAt: now,
    expiresAt,
  });

  const token = jwt.sign(
    {
      sub: admin.email,
      aid: String(admin._id),
      sid,
      role,
      scope: 'admin_full',
      twoFactorVerified: true,
    },
    getJwtSecret(),
    { expiresIn: '2h' },
  );

  return { token, session: sessionDoc, role };
}

// Reads strict Bearer token first (tab-scoped sessionStorage); falls back to HttpOnly cookie
function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  if (req.cookies && typeof req.cookies[ADMIN_COOKIE_NAME] === 'string' && req.cookies[ADMIN_COOKIE_NAME].trim()) {
    return req.cookies[ADMIN_COOKIE_NAME].trim();
  }
  return null;
}

function requirePending2fa(req, res, next) {
  const token = req.body && req.body.tempToken;
  if (!token) {
    return res.status(401).json({ error: 'Missing two-factor verification token. Please sign in again.' });
  }
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.scope !== '2fa_pending') {
      return res.status(401).json({ error: 'Invalid verification stage token.' });
    }
    req.pendingAdminEmail = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ error: 'Verification session expired. Please sign in again.' });
  }
}

async function requireAdminAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  if (
    !ROLES.includes(payload.role) ||
    payload.scope !== 'admin_full' ||
    payload.twoFactorVerified !== true ||
    !payload.sid
  ) {
    return res.status(403).json({ error: 'Two-factor verified admin session required.' });
  }

  try {
    const sessionDoc = await AdminSession.findOne({ sessionHash: hashSessionId(payload.sid) });
    if (!sessionDoc) {
      return res.status(401).json({ error: 'Session has been revoked or logged out. Please sign in again.' });
    }

    const now = Date.now();
    if (sessionDoc.expiresAt.getTime() < now || now - sessionDoc.lastActivityAt.getTime() > SESSION_IDLE_TIMEOUT_MS) {
      await AdminSession.deleteOne({ _id: sessionDoc._id });
      return res.status(401).json({ error: 'Session timed out due to inactivity. Please sign in again.' });
    }

    // Throttle lastActivityAt writes to once per minute to avoid extra DB round-trips
    if (now - sessionDoc.lastActivityAt.getTime() > 60 * 1000) {
      sessionDoc.lastActivityAt = new Date(now);
      await sessionDoc.save();
    }

    req.adminUser = payload;
    req.adminSession = sessionDoc;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function destroyAdminSession(req) {
  const token = extractToken(req);
  if (!token) return;
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.sid) {
      await AdminSession.deleteOne({ sessionHash: hashSessionId(payload.sid) });
    }
  } catch {
    // Ignore expired/invalid tokens during logout
  }
}

async function destroyOtherAdminSessions(adminId, keepSessionId) {
  await AdminSession.deleteMany({
    adminId,
    _id: { $ne: keepSessionId },
  });
}

function clearLegacyAdminCookie(res) {
  res.clearCookie(ADMIN_COOKIE_NAME, getSecureCookieOptions());
}

module.exports = {
  ADMIN_COOKIE_NAME,
  getSecureCookieOptions,
  setAdminSessionCookie,
  signPending2faToken,
  createAdminSession,
  requirePending2fa,
  requireAdminAuth,
  destroyAdminSession,
  destroyOtherAdminSessions,
  clearLegacyAdminCookie,
};
