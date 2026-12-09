const bcrypt = require('bcryptjs');

const BCRYPT_ROUNDS = 12;

async function hashPassword(plainPassword) {
  if (typeof plainPassword !== 'string' || plainPassword.length < 1) {
    throw new Error('Password must be a non-empty string.');
  }
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

async function verifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) return false;
  return bcrypt.compare(plainPassword, passwordHash);
}

/**
 * Validates new user-chosen password strength.
 * Initial prototype temporary passwords for students skip this until forced change.
 */
function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

module.exports = {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
};
