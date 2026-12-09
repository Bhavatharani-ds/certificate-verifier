const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { supabase } = require('../config/supabase');

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.userId,
      role: user.role,
      institutionId: user.institutionId || null,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
      issuer: 'scvp-auth',
      audience: 'scvp-portal',
    }
  );
}

async function authenticate(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies && req.cookies.scvp_token) {
      token = req.cookies.scvp_token;
    }

    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret, {
        issuer: 'scvp-auth',
        audience: 'scvp-portal',
      });
    } catch {
      return res.status(401).json({ message: 'Invalid or expired session token. Please log in again.' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select(
        'userId, fullName, email, registrationNumber, role, institutionId, companyName, accountStatus, mustChangePassword, failedLoginAttempts, lockUntil, lastLoginAt, isDemoAccount'
      )
      .eq('userId', payload.sub)
      .maybeSingle();

    if (error) return next(error);
    if (!user) {
      return res.status(401).json({ message: 'User account no longer exists.' });
    }

    if (user.accountStatus === 'SUSPENDED' || user.accountStatus === 'LOCKED') {
      return res.status(403).json({
        message: `Account is ${user.accountStatus.toLowerCase()}. Contact system administrator.`,
      });
    }

    if (user.institutionId && ['COLLEGE_ADMIN', 'UNIVERSITY_ADMIN'].includes(user.role)) {
      const { data: institution } = await supabase
        .from('institutions')
        .select('*')
        .eq('institutionId', user.institutionId)
        .maybeSingle();

      if (!institution || institution.approvalStatus !== 'APPROVED') {
        return res.status(403).json({
          message: 'Your institution is currently pending approval or suspended.',
        });
      }
      req.institution = institution;
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signAuthToken,
  authenticate,
};
