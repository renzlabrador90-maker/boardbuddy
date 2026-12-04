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
  return Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);
}

async function sendResetEmail(email, token) {
  const url = new URL('/reset-password', process.env.FRONTEND_URL || 'http://localhost:5173');
  url.searchParams.set('token', token);
  const resetUrl = url.toString();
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
      htmlContent: `<p>Use this link to reset your BoardBuddy password:</p><p><a href="${resetUrl.replaceAll('&', '&amp;')}">Reset password</a></p><p>This link expires in 30 minutes. If you did not request it, you can ignore this email.</p>`,
      textContent: `Use this link to reset your BoardBuddy password:\n\n${resetUrl}\n\nThe link expires in 30 minutes. If you did not request it, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Password reset email could not be sent.');
}

module.exports = { hashSecret, matchesHash, makeRecoveryCode, normalizeRecoveryCode, makeResetToken, emailConfigured, sendResetEmail };
