const crypto = require('node:crypto');
const nodemailer = require('nodemailer');

function generateEmailOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

function verifyOtpHash(storedHash, candidateOtp) {
  if (!storedHash || !/^\d{6}$/.test(String(candidateOtp || '').trim())) return false;
  const a = Buffer.from(storedHash, 'hex');
  const b = Buffer.from(hashOtp(candidateOtp), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function maskEmail(email) {
  const [local = '', domain = ''] = String(email || '').split('@');
  if (!domain) return '***';
  const prefix = local.slice(0, Math.min(2, local.length));
  const suffix = local.length > 3 ? local.slice(-1) : '';
  return `${prefix}***${suffix}@${domain}`;
}

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendOtpEmail(toEmail, otp) {
  if (!isSmtpConfigured()) {
    console.log('\n=================================================');
    console.log(`[2FA EMAIL OTP - DEV CONSOLE] To: ${toEmail}`);
    console.log(`Your 6-digit login code is:  ${otp}`);
    console.log('Valid for 5 minutes. (Set SMTP_USER & SMTP_PASS in');
    console.log('backend/.env to send real emails to your inbox!)');
    console.log('=================================================\n');
    return { deliveredVia: 'console' };
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = port === 465;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"Portfolio Admin" <${process.env.SMTP_USER}>`,
    to: toEmail,
    subject: `${otp} is your Admin 2FA verification code`,
    text: `Your 6-digit Portfolio Admin verification code is: ${otp}\n\nThis code expires in 5 minutes. If you did not request it, ignore this email and change your admin password.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 12px;">
        <h2 style="color: #21243D; margin: 0 0 8px;">Admin Two-Factor Verification</h2>
        <p style="color: #555; font-size: 14px;">Use the 6-digit code below to finish signing into your Portfolio Admin console:</p>
        <div style="margin: 22px 0; padding: 16px; background: #EDF7FA; border-radius: 10px; text-align: center;">
          <span style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #21243D;">${otp}</span>
        </div>
        <p style="color: #8695A4; font-size: 12px; margin: 0;">This code expires in <strong>5 minutes</strong>. Never share it with anyone.</p>
      </div>
    `,
  });

  return { deliveredVia: 'email' };
}

module.exports = {
  generateEmailOtp,
  hashOtp,
  verifyOtpHash,
  maskEmail,
  isSmtpConfigured,
  sendOtpEmail,
};
