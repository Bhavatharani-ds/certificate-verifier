const crypto = require('crypto');
const { supabase } = require('../config/supabase');

function computeSha256(fileBuffer) {
  if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
    throw new Error('Cannot compute SHA-256 hash: invalid or empty file buffer.');
  }
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
}

function timingSafeEqualHex(hashA, hashB) {
  if (typeof hashA !== 'string' || typeof hashB !== 'string') return false;
  const normA = hashA.trim().toLowerCase();
  const normB = hashB.trim().toLowerCase();
  if (normA.length !== 64 || normB.length !== 64) return false;
  if (!/^[a-f0-9]{64}$/.test(normA) || !/^[a-f0-9]{64}$/.test(normB)) return false;
  return crypto.timingSafeEqual(Buffer.from(normA, 'utf8'), Buffer.from(normB, 'utf8'));
}

async function getNextCounter(counterName) {
  const { data, error } = await supabase.rpc('get_next_sequence', {
    counter_name: counterName,
  });
  if (error) {
    throw new Error(`Counter sequence error (${counterName}): ${error.message}`);
  }
  return data;
}

async function generateCertificateId(issueDate) {
  const year = issueDate ? new Date(issueDate).getFullYear() : new Date().getFullYear();
  const safeYear =
    Number.isInteger(year) && year >= 1950 && year <= 2100 ? year : new Date().getFullYear();
  const seq = await getNextCounter(`CERT_${safeYear}`);
  return `CERT-SC-${safeYear}-${String(seq).padStart(5, '0')}`;
}

async function generateEntityId(prefix, counterKey) {
  const seq = await getNextCounter(counterKey || prefix);
  return `${prefix}-${String(seq).padStart(5, '0')}`;
}

function generateResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  return { rawToken, tokenHash };
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

module.exports = {
  computeSha256,
  timingSafeEqualHex,
  generateCertificateId,
  generateEntityId,
  generateResetToken,
  hashToken,
};
