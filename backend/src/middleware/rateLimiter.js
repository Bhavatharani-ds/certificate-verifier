const rateLimit = require('express-rate-limit');
const config = require('../config/env');

const isTest = config.nodeEnv === 'test';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 5000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests from this IP. Please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 500 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login or password attempts. Please wait 15 minutes before retrying.' },
});

const verifyLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: isTest ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Verification rate limit exceeded. Please wait briefly.' },
});

module.exports = {
  apiLimiter,
  authLimiter,
  verifyLimiter,
};
