const crypto = require('node:crypto');
const nodemailer = require('nodemailer');
const { CircuitBreaker } = require('./circuitBreaker');
const logger = require('./logger');

const emailBreaker = new CircuitBreaker({
  name: 'email-provider',
  failureThreshold: 3,
  resetTimeoutMs: 30000,
});

function getEmailBreakerStats() {
  return emailBreaker.getStats();
}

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

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isEmailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY ||
      process.env.BREVO_API_KEY ||
      (process.env.SMTP_USER && process.env.SMTP_PASS),
  );
}

function isSmtpConfigured() {
  return isEmailConfigured();
}

function parseSender(rawFrom, fallbackEmail, fallbackName) {
  const s = String(rawFrom || '').trim();
  const angleMatch = s.match(/^"?([^"<]+)"?\s*<([^>]+)>$/);
  if (angleMatch) {
    return { name: angleMatch[1].trim(), email: angleMatch[2].trim() };
  }
  if (s.includes('@')) {
    return { name: fallbackName || 'Portfolio', email: s };
  }
  return { name: fallbackName || 'Portfolio', email: fallbackEmail || '' };
}

function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function _deliverEmailRaw({ from, to, replyTo, replyToEmail, replyToName, subject, text, html, brandName }) {
  // 1) Resend HTTPS API (port 443 — works on Render Free tier where SMTP ports are blocked)
  if (process.env.RESEND_API_KEY) {
    const resendFrom =
      process.env.RESEND_FROM ||
      process.env.EMAIL_FROM ||
      `${brandName || 'Portfolio'} <onboarding@resend.dev>`;
    const payload = {
      from: resendFrom,
      to: [to],
      subject,
      html,
      text,
    };
    if (replyToEmail) payload.reply_to = replyToEmail;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Resend email failed (${res.status}): ${errBody.slice(0, 180)}`);
    }
    return { deliveredVia: 'email' };
  }

  // 2) Brevo HTTPS API (port 443 — free 300/day, verify any Gmail sender without a domain)
  if (process.env.BREVO_API_KEY) {
    const sender = parseSender(
      process.env.BREVO_FROM || process.env.EMAIL_FROM || process.env.SMTP_FROM,
      process.env.SMTP_USER || process.env.ADMIN_EMAIL,
      brandName || 'Portfolio',
    );
    const payload = {
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    };
    if (replyToEmail) {
      payload.replyTo = replyToName ? { email: replyToEmail, name: replyToName } : { email: replyToEmail };
    }

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Brevo email failed (${res.status}): ${errBody.slice(0, 180)}`);
    }
    return { deliveredVia: 'email' };
  }

  // 3) Standard SMTP (local dev or hosts that allow outbound SMTP ports 465/587)
  const transporter = createTransporter();
  const mailOptions = { from, to, subject, text, html };
  if (replyTo) mailOptions.replyTo = replyTo;
  await transporter.sendMail(mailOptions);
  return { deliveredVia: 'email' };
}

async function deliverEmail(args) {
  return emailBreaker.execute(() => _deliverEmailRaw(args));
}

function summarizeUserAgent(ua) {
  const s = String(ua || '');
  if (!s) return 'Web browser';
  let browser = 'Browser';
  if (/Edg\//i.test(s)) browser = 'Microsoft Edge';
  else if (/Chrome\//i.test(s) && !/Edg\//i.test(s)) browser = 'Google Chrome';
  else if (/Firefox\//i.test(s)) browser = 'Mozilla Firefox';
  else if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) browser = 'Safari';

  let os = '';
  if (/Windows/i.test(s)) os = 'Windows';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/iPhone|iPad/i.test(s)) os = 'iOS';
  else if (/Mac OS X/i.test(s)) os = 'macOS';
  else if (/Linux/i.test(s)) os = 'Linux';

  return os ? `${browser} on ${os}` : browser;
}

function deriveInitials(name, customInitials) {
  const clean = String(customInitials || '').trim().toUpperCase().slice(0, 3);
  if (clean) return clean;
  const parts = String(name || 'RP')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RP';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatEmailTimestamp(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: process.env.TZ || 'Asia/Kolkata',
    }).format(date);
  } catch {
    return date.toUTCString();
  }
}

function buildEmailShell({ preheader, initials, brandName, eyebrow, title, subtitle, bodyHtml, footerNote }) {
  const safeBrand = escapeHtml(brandName || 'Portfolio');
  const safeInitials = escapeHtml(initials || 'RP');
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader || title)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F1F5F9;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border-radius:18px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 12px 32px -12px rgba(33,36,61,0.14);">
          <!-- Accent Bar -->
          <tr>
            <td style="height:5px;background:linear-gradient(90deg,#00A8CC 0%,#22577A 50%,#FF6464 100%);font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Dark Navy Header -->
          <tr>
            <td style="background-color:#19223B;padding:28px 32px 26px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="width:46px;vertical-align:middle;">
                    <div style="width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,#00A8CC 0%,#22577A 100%);text-align:center;line-height:42px;font-size:17px;font-weight:900;letter-spacing:-0.5px;color:#FFFFFF;border:1px solid rgba(255,255,255,0.18);">
                      ${safeInitials}
                    </div>
                  </td>
                  <td style="vertical-align:middle;padding-left:10px;">
                    <p style="margin:0;font-size:15px;font-weight:800;color:#FFFFFF;letter-spacing:0.2px;">${safeBrand}</p>
                    <p style="margin:2px 0 0;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#67E8F9;">${escapeHtml(eyebrow || 'Security Notice')}</p>
                  </td>
                </tr>
              </table>
              <h1 style="margin:22px 0 6px;font-size:24px;line-height:1.25;font-weight:800;color:#FFFFFF;">${escapeHtml(title)}</h1>
              ${subtitle ? `<p style="margin:0;font-size:14px;line-height:1.55;color:#CBD5E1;">${escapeHtml(subtitle)}</p>` : ''}
            </td>
          </tr>
          <!-- Content Body -->
          <tr>
            <td style="padding:30px 32px 28px;color:#1E293B;font-size:14px;line-height:1.65;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:18px 32px;">
              <p style="margin:0 0 4px;font-size:12px;color:#64748B;line-height:1.5;">${escapeHtml(footerNote || `Sent automatically from ${brandName || 'Portfolio'}.`)}</p>
              <p style="margin:0;font-size:11px;color:#94A3B8;">&copy; ${year} ${safeBrand}. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendOtpEmail(toEmail, otp, meta = {}) {
  const brandName = meta.brandName || 'Portfolio Admin';
  const recipientName = meta.recipientName ? String(meta.recipientName).trim().split(/\s+/)[0] : 'Admin';
  const initials = deriveInitials(meta.brandName || recipientName, meta.brandInitials);
  const deviceLabel = summarizeUserAgent(meta.userAgent);
  const requestedAt = formatEmailTimestamp(new Date());
  const ipLabel = meta.ip ? String(meta.ip).replace(/^::ffff:/, '') : 'Direct connection';

  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[2FA DEV CONSOLE] Code for ${maskEmail(toEmail)}: ${otp} (valid 5m)`);
    } else if (process.env.NODE_ENV !== 'test') {
      logger.warn('2FA OTP requested but no email provider is configured', { to: maskEmail(toEmail) });
    }
    return { deliveredVia: 'console' };
  }

  const digits = String(otp).split('');
  const digitCellsHtml = digits
    .map(
      (d) => `<td align="center" style="padding:0 4px;">
        <div style="width:46px;height:56px;line-height:56px;background-color:#FFFFFF;border:2px solid #00A8CC;border-radius:12px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:28px;font-weight:800;color:#19223B;box-shadow:0 2px 6px rgba(0,168,204,0.12);">${escapeHtml(d)}</div>
      </td>`,
    )
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15px;color:#1E293B;">Hello <strong>${escapeHtml(recipientName)}</strong>,</p>
    <p style="margin:0 0 22px;color:#475569;">Use this one-time 6-digit verification code to complete your sign-in to the <strong>${escapeHtml(brandName)}</strong> console.</p>

    <!-- OTP Box Container -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F0F9FB;border:1px solid #CBEAF0;border-radius:14px;padding:24px 12px;margin:0 0 18px;">
      <tr>
        <td align="center" style="padding-bottom:12px;">
          <span style="display:inline-block;padding:4px 12px;background-color:#19223B;color:#FFFFFF;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">Verification Code</span>
        </td>
      </tr>
      <tr>
        <td align="center">
          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
            <tr>${digitCellsHtml}</tr>
          </table>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding-top:14px;">
          <p style="margin:0;font-size:12px;color:#22577A;font-weight:600;">&#9201;&nbsp; Valid for 5 minutes &middot; Single use only</p>
        </td>
      </tr>
    </table>

    <!-- Quick Copy Fallback -->
    <p style="margin:0 0 20px;text-align:center;font-size:12px;color:#64748B;">
      Having trouble viewing boxes? Your code is <strong style="font-family:monospace;font-size:14px;letter-spacing:2px;color:#19223B;">${escapeHtml(otp)}</strong>
    </p>

    <!-- Request Details -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px 16px;margin:0 0 20px;">
      <tr>
        <td style="padding:4px 0;font-size:12px;color:#64748B;width:105px;">Time</td>
        <td style="padding:4px 0;font-size:12px;color:#0F172A;font-weight:600;">${escapeHtml(requestedAt)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:12px;color:#64748B;">Device</td>
        <td style="padding:4px 0;font-size:12px;color:#0F172A;font-weight:600;">${escapeHtml(deviceLabel)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:12px;color:#64748B;">IP Address</td>
        <td style="padding:4px 0;font-size:12px;color:#0F172A;font-weight:600;">${escapeHtml(ipLabel)}</td>
      </tr>
    </table>

    <!-- Security Warning -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FFF5F5;border-left:4px solid #FF6464;border-radius:8px;padding:12px 16px;">
      <tr>
        <td style="font-size:12.5px;line-height:1.55;color:#7F1D1D;">
          <strong>Didn&rsquo;t request this sign-in?</strong> Ignore this email and change your admin password immediately. Never share this OTP code with anyone.
        </td>
      </tr>
    </table>
  `;

  const html = buildEmailShell({
    preheader: `Your login code is ${otp}. Valid for 5 minutes.`,
    initials,
    brandName,
    eyebrow: 'Two-Factor Verification',
    title: 'Confirm your admin login',
    subtitle: `Requested for ${toEmail}`,
    bodyHtml,
    footerNote: `Automated security email from ${brandName}. Please do not reply to this message.`,
  });

  const text = [
    `Hello ${recipientName},`,
    '',
    `Your 6-digit ${brandName} verification code is: ${otp}`,
    'This code expires in 5 minutes and can only be used once.',
    '',
    `Time: ${requestedAt}`,
    `Device: ${deviceLabel}`,
    `IP: ${ipLabel}`,
    '',
    'If you did not request this login, ignore this email and update your admin password right away.',
  ].join('\n');

  return deliverEmail({
    from: process.env.SMTP_FROM || `"${brandName}" <${process.env.SMTP_USER || toEmail}>`,
    to: toEmail,
    subject: `${otp} — Your ${brandName} verification code`,
    text,
    html,
    brandName,
  });
}

async function sendContactNotificationEmail(messageDoc, ownerEmail, meta = {}) {
  if (!ownerEmail) return { deliveredVia: 'skipped', reason: 'no_recipient' };

  const brandName = meta.brandName || 'Portfolio';
  const initials = deriveInitials(brandName, meta.brandInitials);
  const receivedAt = formatEmailTimestamp(messageDoc.createdAt ? new Date(messageDoc.createdAt) : new Date());
  const clientOrigin = process.env.CLIENT_ORIGIN || '';
  const adminInboxUrl = clientOrigin ? `${clientOrigin.replace(/\/$/, '')}/admin` : '';

  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV !== 'test') {
      logger.info('Contact email notification queued (dev console mode)', {
        to: maskEmail(ownerEmail),
        subject: messageDoc.subject,
      });
    }
    return { deliveredVia: 'console' };
  }

  const safeMsgHtml = escapeHtml(messageDoc.message).replace(/\r?\n/g, '<br />');

  const bodyHtml = `
    <p style="margin:0 0 18px;color:#475569;">You received a new inquiry from your portfolio contact page. It has also been saved to your Admin Inbox.</p>

    <!-- Sender Card -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:16px 18px;margin:0 0 18px;">
      <tr>
        <td style="padding:4px 0;font-size:12px;color:#64748B;width:90px;">From</td>
        <td style="padding:4px 0;font-size:13.5px;color:#0F172A;font-weight:700;">${escapeHtml(messageDoc.name)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:12px;color:#64748B;">Email</td>
        <td style="padding:4px 0;font-size:13.5px;"><a href="mailto:${escapeHtml(messageDoc.email)}" style="color:#0088AA;text-decoration:none;font-weight:600;">${escapeHtml(messageDoc.email)}</a></td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:12px;color:#64748B;">Subject</td>
        <td style="padding:4px 0;font-size:13.5px;color:#0F172A;font-weight:600;">${escapeHtml(messageDoc.subject)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:12px;color:#64748B;">Received</td>
        <td style="padding:4px 0;font-size:12.5px;color:#475569;">${escapeHtml(receivedAt)}</td>
      </tr>
    </table>

    <!-- Message Body -->
    <div style="background-color:#FFFFFF;border:1px solid #CBEAF0;border-left:4px solid #00A8CC;border-radius:10px;padding:18px 20px;margin:0 0 22px;">
      <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#0088AA;">Message</p>
      <p style="margin:0;font-size:14.5px;line-height:1.65;color:#1E293B;">${safeMsgHtml}</p>
    </div>

    <!-- Action Buttons -->
    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
      <tr>
        <td style="padding-right:10px;">
          <a href="mailto:${escapeHtml(messageDoc.email)}?subject=${encodeURIComponent(`Re: ${messageDoc.subject}`)}" style="display:inline-block;padding:11px 22px;background-color:#FF6464;color:#FFFFFF;text-decoration:none;border-radius:9px;font-size:13.5px;font-weight:700;">Reply to ${escapeHtml(messageDoc.name.split(/\s+/)[0])}</a>
        </td>
        ${
          adminInboxUrl
            ? `<td>
                <a href="${escapeHtml(adminInboxUrl)}" style="display:inline-block;padding:11px 20px;background-color:#19223B;color:#FFFFFF;text-decoration:none;border-radius:9px;font-size:13.5px;font-weight:700;">Open Admin Inbox</a>
              </td>`
            : ''
        }
      </tr>
    </table>
  `;

  const html = buildEmailShell({
    preheader: `New message from ${messageDoc.name}: ${messageDoc.subject}`,
    initials,
    brandName,
    eyebrow: 'New Contact Inquiry',
    title: messageDoc.subject,
    subtitle: `Sent by ${messageDoc.name} (${messageDoc.email})`,
    bodyHtml,
    footerNote: `You can hit Reply directly to respond to ${messageDoc.email}.`,
  });

  const text = [
    `New portfolio message received (${receivedAt})`,
    '',
    `From: ${messageDoc.name} <${messageDoc.email}>`,
    `Subject: ${messageDoc.subject}`,
    '',
    'Message:',
    messageDoc.message,
    '',
    'Reply directly to this email to respond.',
  ].join('\n');

  const safeReplyName = String(messageDoc.name).replace(/["<>\r\n]/g, '').trim();
  return deliverEmail({
    from: process.env.SMTP_FROM || `"${brandName}" <${process.env.SMTP_USER || ownerEmail}>`,
    to: ownerEmail,
    replyTo: `"${safeReplyName}" <${messageDoc.email}>`,
    replyToEmail: messageDoc.email,
    replyToName: safeReplyName,
    subject: `[Portfolio Inquiry] ${messageDoc.subject}`,
    text,
    html,
    brandName,
  });
}

module.exports = {
  generateEmailOtp,
  hashOtp,
  verifyOtpHash,
  maskEmail,
  isEmailConfigured,
  isSmtpConfigured,
  sendOtpEmail,
  sendContactNotificationEmail,
  getEmailBreakerStats,
};
