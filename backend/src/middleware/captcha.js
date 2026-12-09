const crypto = require('crypto');
const config = require('../config/env');

// In-memory replay protection cache for built-in CAPTCHA challenges
const usedChallenges = new Map();

function pruneExpiredChallenges() {
  const now = Date.now();
  for (const [id, exp] of usedChallenges.entries()) {
    if (exp <= now) {
      usedChallenges.delete(id);
    }
  }
}

setInterval(pruneExpiredChallenges, 60 * 1000).unref();

function signBuiltinChallenge(challengeId, answer, expiresAt) {
  return crypto
    .createHmac('sha256', config.captchaSecret)
    .update(`${challengeId}:${String(answer).trim()}:${expiresAt}`)
    .digest('hex');
}

function generateBuiltinCaptcha() {
  const a = crypto.randomInt(2, 19);
  const b = crypto.randomInt(1, 15);
  const useSubtraction = a > b && crypto.randomInt(0, 2) === 1;
  const answer = useSubtraction ? a - b : a + b;
  const question = useSubtraction ? `What is ${a} - ${b}?` : `What is ${a} + ${b}?`;
  const challengeId = crypto.randomBytes(12).toString('hex');
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  const signature = signBuiltinChallenge(challengeId, answer, expiresAt);

  return {
    provider: 'builtin',
    challengeId,
    question,
    expiresAt,
    signature,
  };
}

async function verifyExternalCaptcha(provider, token, remoteIp) {
  if (!token) return false;
  if (provider === 'turnstile') {
    const body = new URLSearchParams({
      secret: config.turnstileSecretKey,
      response: token,
      remoteip: remoteIp || '',
    });
    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    const data = await resp.json();
    return Boolean(data && data.success);
  }
  if (provider === 'recaptcha') {
    const body = new URLSearchParams({
      secret: config.recaptchaSecretKey,
      response: token,
      remoteip: remoteIp || '',
    });
    const resp = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body,
    });
    const data = await resp.json();
    return Boolean(data && data.success);
  }
  return false;
}

/**
 * Express middleware verifying CAPTCHA on student/sensitive login endpoints.
 */
async function verifyCaptchaMiddleware(req, res, next) {
  try {
    const provider = config.captchaProvider;

    if (provider === 'turnstile' || provider === 'recaptcha') {
      const token = req.body.captchaToken;
      const ok = await verifyExternalCaptcha(provider, token, req.ip);
      if (!ok) {
        return res.status(400).json({ message: 'CAPTCHA verification failed. Please retry.' });
      }
      return next();
    }

    // Built-in cryptographic CAPTCHA verification
    const { captchaChallengeId, captchaAnswer, captchaSignature, captchaExpiresAt } = req.body;
    if (!captchaChallengeId || captchaAnswer === undefined || !captchaSignature || !captchaExpiresAt) {
      return res.status(400).json({ message: 'CAPTCHA verification is required.' });
    }

    const expiresAtNum = Number(captchaExpiresAt);
    if (!Number.isFinite(expiresAtNum) || expiresAtNum < Date.now()) {
      return res.status(400).json({ message: 'CAPTCHA challenge expired. Please refresh the challenge.' });
    }

    if (usedChallenges.has(captchaChallengeId)) {
      return res.status(400).json({ message: 'CAPTCHA challenge already used. Please request a new one.' });
    }

    const expectedSig = signBuiltinChallenge(captchaChallengeId, captchaAnswer, expiresAtNum);
    const sigBuf = Buffer.from(String(captchaSignature), 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(400).json({ message: 'Incorrect CAPTCHA answer. Please try again.' });
    }

    usedChallenges.set(captchaChallengeId, expiresAtNum);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  generateBuiltinCaptcha,
  verifyCaptchaMiddleware,
};
