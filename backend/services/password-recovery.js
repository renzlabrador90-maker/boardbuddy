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

module.exports = { hashSecret, matchesHash, makeRecoveryCode, normalizeRecoveryCode };
