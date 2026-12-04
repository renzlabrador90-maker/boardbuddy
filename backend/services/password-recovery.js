const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');

function hashSecret(value) {
  return createHash('sha256').update(value).digest('hex');
}

function matchesHash(value, hash) {
  return typeof hash === 'string' && /^[a-f0-9]{64}$/i.test(hash) &&
    timingSafeEqual(Buffer.from(hashSecret(value), 'hex'), Buffer.from(hash, 'hex'));
}

function makeRecoveryCode() {
  return randomBytes(12).toString('hex').toUpperCase().match(/.{1,6}/g).join('-');
}

function normalizeRecoveryCode(value) {
  return typeof value === 'string' ? value.replace(/[^a-fA-F0-9]/g, '').toUpperCase() : '';
}

function makeResetToken() {
  return randomBytes(32).toString('hex');
}

function emailConfigured() {
  return Boolean(
    (process.env.MAILJET_API_KEY && process.env.MAILJET_SECRET_KEY && process.env.MAILJET_SENDER_EMAIL) ||
    (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL)
  );
}

async function sendResetEmail(email, token) {
  const url = new URL('/reset-password', process.env.FRONTEND_URL || 'http://localhost:5173');
  url.searchParams.set('token', token);
  const resetUrl = url.toString();
  const htmlContent = `<p>Use this link to reset your BoardBuddy password:</p><p><a href="${resetUrl.replaceAll('&', '&amp;')}">Reset password</a></p><p>This link expires in 30 minutes. If you did not request it, you can ignore this email.</p>`;

  if (process.env.MAILJET_API_KEY && process.env.MAILJET_SECRET_KEY && process.env.MAILJET_SENDER_EMAIL) {
    const response = await fetch('https://api.mailjet.com/v3.1/send', {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${process.env.MAILJET_API_KEY}:${process.env.MAILJET_SECRET_KEY}`).toString('base64')}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        Messages: [{
          From: { Email: process.env.MAILJET_SENDER_EMAIL, Name: process.env.MAILJET_SENDER_NAME || 'BoardBuddy' },
          To: [{ Email: email }],
          Subject: 'Reset your BoardBuddy password',
          TextPart: `Use this link to reset your BoardBuddy password: ${resetUrl}\n\nThis link expires in 30 minutes. If you did not request it, you can ignore this email.`,
          HTMLPart: htmlContent,
        }],
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Password reset email could not be sent.');
    const result = await response.json();
    if (result.Messages?.[0]?.Status !== 'success') throw new Error('Password reset email could not be sent.');
    return;
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: process.env.BREVO_SENDER_EMAIL, name: process.env.BREVO_SENDER_NAME || 'BoardBuddy' },
      to: [{ email }],
      subject: 'Reset your BoardBuddy password',
      htmlContent,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Password reset email could not be sent.');
}

module.exports = { hashSecret, matchesHash, makeRecoveryCode, normalizeRecoveryCode, makeResetToken, emailConfigured, sendResetEmail };
