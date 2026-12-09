const validator = require('validator');

/**
 * Recursively strips MongoDB operator keys ($...) and dotted keys to prevent NoSQL injection.
 */
function sanitizeObject(obj) {
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }
  if (obj !== null && typeof obj === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(obj)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeObject(val);
    }
    return clean;
  }
  if (typeof obj === 'string') {
    return obj.replace(/\0/g, '').trim();
  }
  return obj;
}

function noSqlSanitizer(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
}

function cleanString(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return validator.stripLow(value.trim()).slice(0, maxLen);
}

function isValidEmail(email) {
  return typeof email === 'string' && validator.isEmail(email.trim());
}

module.exports = {
  noSqlSanitizer,
  cleanString,
  isValidEmail,
};
