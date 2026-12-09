const config = require('../config/env');
const { supabase } = require('../config/supabase');
const { generateBuiltinCaptcha } = require('../middleware/captcha');
const { signAuthToken } = require('../middleware/auth');
const { hashPassword, verifyPassword, validatePasswordStrength } = require('../utils/password');
const { generateEntityId, generateResetToken, hashToken } = require('../utils/crypto');
const { recordAuditLog } = require('../utils/audit');
const { cleanString, isValidEmail } = require('../middleware/validate');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

function sanitizeUserResponse(userDoc, institutionDoc = null) {
  return {
    userId: userDoc.userId,
    fullName: userDoc.fullName,
    email: userDoc.email,
    registrationNumber: userDoc.registrationNumber || null,
    role: userDoc.role,
    institutionId: userDoc.institutionId || null,
    institutionName: institutionDoc ? institutionDoc.institutionName : null,
    companyName: userDoc.companyName || null,
    accountStatus: userDoc.accountStatus,
    mustChangePassword: Boolean(userDoc.mustChangePassword),
    lastLoginAt: userDoc.lastLoginAt,
    isDemoAccount: Boolean(userDoc.isDemoAccount),
  };
}

function setAuthCookie(res, token) {
  res.cookie('scvp_token', token, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  });
}

exports.getCaptchaChallenge = async (_req, res) => {
  if (config.captchaProvider !== 'builtin') {
    return res.json({ provider: config.captchaProvider });
  }
  res.json(generateBuiltinCaptcha());
};

async function handleLoginAttempt(req, res, expectedRole = null) {
  const { identifier, password } = req.body;
  const cleanId = cleanString(identifier, 160);

  if (!cleanId || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Username/email and password are required.' });
  }

  let query = supabase.from('users').select('*');
  if (expectedRole === 'STUDENT') {
    query = query.eq('registrationNumber', cleanId.toUpperCase()).eq('role', 'STUDENT');
  } else {
    query = query.or(`email.eq.${cleanId.toLowerCase()},registrationNumber.eq.${cleanId.toUpperCase()}`);
    if (expectedRole) {
      query = query.eq('role', expectedRole);
    }
  }

  const { data: user, error: userErr } = await query.maybeSingle();
  if (userErr) throw userErr;

  if (!user) {
    await recordAuditLog({
      req,
      userId: cleanId,
      actorRole: expectedRole || 'UNKNOWN',
      action: 'LOGIN_FAILED',
      actionDescription: `Failed login attempt for unknown identifier "${cleanId}"`,
    });
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  if (user.accountStatus === 'SUSPENDED') {
    return res.status(403).json({
      message: 'This account has been suspended. Please contact the portal administrator.',
    });
  }

  if (user.lockUntil && new Date(user.lockUntil).getTime() > Date.now()) {
    await recordAuditLog({
      req,
      userId: user.userId,
      actorRole: user.role,
      action: 'LOGIN_BLOCKED_LOCKED',
      actionDescription: `Blocked login attempt on temporarily locked account ${user.userId}`,
    });
    return res.status(423).json({
      message: 'Account temporarily locked due to repeated failed login attempts. Try again in 15 minutes.',
    });
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    const nextAttempts = (user.failedLoginAttempts || 0) + 1;
    const lockUntil = nextAttempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_DURATION_MS).toISOString() : null;
    await supabase
      .from('users')
      .update({ failedLoginAttempts: nextAttempts, lockUntil })
      .eq('userId', user.userId);

    await recordAuditLog({
      req,
      userId: user.userId,
      actorRole: user.role,
      action: 'LOGIN_FAILED',
      actionDescription: `Failed password attempt (${nextAttempts}/${MAX_FAILED_ATTEMPTS}) for ${user.userId}`,
    });

    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  let institutionDoc = null;
  if (user.institutionId) {
    const { data: inst } = await supabase
      .from('institutions')
      .select('*')
      .eq('institutionId', user.institutionId)
      .maybeSingle();
    institutionDoc = inst;

    if (
      ['COLLEGE_ADMIN', 'UNIVERSITY_ADMIN'].includes(user.role) &&
      (!institutionDoc || institutionDoc.approvalStatus !== 'APPROVED')
    ) {
      await recordAuditLog({
        req,
        userId: user.userId,
        actorRole: user.role,
        action: 'LOGIN_DENIED_INSTITUTION',
        actionDescription: `Login blocked because institution ${user.institutionId} is not approved`,
      });
      return res.status(403).json({
        message: 'Your institution is pending approval or currently suspended.',
      });
    }
  }

  const nowIso = new Date().toISOString();
  await supabase
    .from('users')
    .update({ failedLoginAttempts: 0, lockUntil: null, lastLoginAt: nowIso })
    .eq('userId', user.userId);

  user.lastLoginAt = nowIso;
  const token = signAuthToken(user);
  setAuthCookie(res, token);

  await recordAuditLog({
    req,
    userId: user.userId,
    actorRole: user.role,
    action: 'LOGIN_SUCCESS',
    actionDescription: `User ${user.userId} (${user.role}) logged in successfully`,
  });

  return res.json({
    token,
    user: sanitizeUserResponse(user, institutionDoc),
  });
}

exports.loginStudent = async (req, res, next) => {
  try {
    await handleLoginAttempt(req, res, 'STUDENT');
  } catch (err) {
    next(err);
  }
};

exports.loginRole = (role) => async (req, res, next) => {
  try {
    await handleLoginAttempt(req, res, role);
  } catch (err) {
    next(err);
  }
};

exports.registerCompany = async (req, res, next) => {
  try {
    const fullName = cleanString(req.body.fullName, 120);
    const companyName = cleanString(req.body.companyName, 160);
    const email = cleanString(req.body.email, 160).toLowerCase();
    const password = req.body.password;

    if (!fullName || !companyName || !isValidEmail(email)) {
      return res.status(400).json({ message: 'Full name, company name, and valid email are required.' });
    }

    const pwError = validatePasswordStrength(password);
    if (pwError) {
      return res.status(400).json({ message: pwError });
    }

    const { data: existing } = await supabase.from('users').select('userId').eq('email', email).maybeSingle();
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const userId = await generateEntityId('USR', 'USER');
    const passwordHash = await hashPassword(password);

    const { data: user, error } = await supabase
      .from('users')
      .insert({
        userId,
        fullName,
        email,
        companyName,
        passwordHash,
        role: 'COMPANY',
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
      })
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: user.userId,
      actorRole: 'COMPANY',
      action: 'COMPANY_REGISTERED',
      actionDescription: `Company recruiter account registered for "${companyName}" (${email})`,
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    res.status(201).json({
      message: 'Company account registered successfully.',
      token,
      user: sanitizeUserResponse(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.registerInstitutionRequest = async (req, res, next) => {
  try {
    const institutionName = cleanString(req.body.institutionName, 180);
    const institutionType = req.body.institutionType === 'UNIVERSITY' ? 'UNIVERSITY' : 'COLLEGE';
    const universityName = cleanString(req.body.universityName, 180);
    const accreditationDetails = cleanString(req.body.accreditationDetails, 240);
    const officialEmail = cleanString(req.body.officialEmail, 160).toLowerCase();
    const address = cleanString(req.body.address, 300);

    if (!institutionName || !isValidEmail(officialEmail) || !address) {
      return res.status(400).json({
        message: 'Institution name, valid official email, and address are required.',
      });
    }

    const institutionId = await generateEntityId('INST', 'INSTITUTION');
    const { data: inst, error } = await supabase
      .from('institutions')
      .insert({
        institutionId,
        institutionName,
        institutionType,
        universityName: institutionType === 'UNIVERSITY' ? institutionName : universityName,
        accreditationDetails,
        officialEmail,
        address,
        approvalStatus: 'PENDING',
      })
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: officialEmail,
      actorRole: 'PUBLIC',
      action: 'INSTITUTION_REQUEST_SUBMITTED',
      targetId: institutionId,
      actionDescription: `Institution onboarding request submitted for "${institutionName}" (${institutionId})`,
    });

    res.status(201).json({
      message: 'Institution registration request submitted. Awaiting Super Admin approval.',
      institution: inst,
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const pwError = validatePasswordStrength(newPassword);
    if (pwError) {
      return res.status(400).json({ message: pwError });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('userId', req.user.userId)
      .maybeSingle();

    if (error) throw error;
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (!user.mustChangePassword) {
      const ok = await verifyPassword(currentPassword, user.passwordHash);
      if (!ok) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
    } else if (currentPassword) {
      const ok = await verifyPassword(currentPassword, user.passwordHash);
      if (!ok) {
        return res.status(400).json({ message: 'Temporary password does not match.' });
      }
    }

    if (currentPassword && currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from your temporary/current password.' });
    }

    const passwordHash = await hashPassword(newPassword);
    await supabase
      .from('users')
      .update({ passwordHash, mustChangePassword: false })
      .eq('userId', user.userId);

    await recordAuditLog({
      req,
      userId: user.userId,
      actorRole: user.role,
      action: 'PASSWORD_CHANGED',
      actionDescription: `User ${user.userId} updated their password`,
    });

    res.json({
      message: 'Password updated successfully.',
      mustChangePassword: false,
    });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const identifier = cleanString(req.body.identifier, 160);
    if (!identifier) {
      return res.status(400).json({ message: 'Email or registration number is required.' });
    }

    const { data: user } = await supabase
      .from('users')
      .select('userId, role')
      .or(`email.eq.${identifier.toLowerCase()},registrationNumber.eq.${identifier.toUpperCase()}`)
      .maybeSingle();

    let demoResetToken = null;
    if (user) {
      const { rawToken, tokenHash } = generateResetToken();
      await supabase
        .from('users')
        .update({
          resetPasswordTokenHash: tokenHash,
          resetPasswordExpiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        })
        .eq('userId', user.userId);

      await recordAuditLog({
        req,
        userId: user.userId,
        actorRole: user.role,
        action: 'PASSWORD_RESET_REQUESTED',
        actionDescription: `Password reset token generated for ${user.userId}`,
      });

      if (config.nodeEnv !== 'production') {
        demoResetToken = rawToken;
      }
    }

    res.json({
      message:
        'If an account matches that email or registration number, password reset instructions have been generated.',
      ...(demoResetToken ? { prototypeResetToken: demoResetToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token) {
      return res.status(400).json({ message: 'Reset token is required.' });
    }
    const pwError = validatePasswordStrength(newPassword);
    if (pwError) {
      return res.status(400).json({ message: pwError });
    }

    const tokenHash = hashToken(token);
    const { data: user } = await supabase
      .from('users')
      .select('userId, role')
      .eq('resetPasswordTokenHash', tokenHash)
      .gt('resetPasswordExpiresAt', new Date().toISOString())
      .maybeSingle();

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired password reset token.' });
    }

    const passwordHash = await hashPassword(newPassword);
    await supabase
      .from('users')
      .update({
        passwordHash,
        mustChangePassword: false,
        resetPasswordTokenHash: null,
        resetPasswordExpiresAt: null,
        failedLoginAttempts: 0,
        lockUntil: null,
      })
      .eq('userId', user.userId);

    await recordAuditLog({
      req,
      userId: user.userId,
      actorRole: user.role,
      action: 'PASSWORD_RESET_COMPLETED',
      actionDescription: `Password reset completed for ${user.userId}`,
    });

    res.json({ message: 'Password has been reset. You may now log in with your new password.' });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    let institutionDoc = null;
    if (req.user.institutionId) {
      const { data } = await supabase
        .from('institutions')
        .select('*')
        .eq('institutionId', req.user.institutionId)
        .maybeSingle();
      institutionDoc = data;
    }

    let studentProfile = null;
    if (req.user.role === 'STUDENT' && req.user.registrationNumber) {
      const { data } = await supabase
        .from('students')
        .select('*')
        .eq('registrationNumber', req.user.registrationNumber)
        .maybeSingle();
      studentProfile = data;
    }

    res.json({
      user: sanitizeUserResponse(req.user, institutionDoc),
      studentProfile,
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res) => {
  res.clearCookie('scvp_token', { path: '/' });
  if (req.user) {
    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'LOGOUT',
      actionDescription: `User ${req.user.userId} logged out`,
    });
  }
  res.json({ message: 'Logged out successfully.' });
};
