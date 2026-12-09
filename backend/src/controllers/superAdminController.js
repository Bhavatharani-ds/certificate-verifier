const { supabase } = require('../config/supabase');
const { hashPassword, validatePasswordStrength } = require('../utils/password');
const { generateEntityId } = require('../utils/crypto');
const { recordAuditLog } = require('../utils/audit');
const { cleanString, isValidEmail } = require('../middleware/validate');

exports.getSystemOverview = async (_req, res, next) => {
  try {
    const [
      totalInst,
      pendInst,
      suspInst,
      totalStu,
      totalCert,
      verCert,
      revCert,
      totalVer,
      invVer,
      failLog,
      recentSus,
    ] = await Promise.all([
      supabase.from('institutions').select('*', { count: 'exact', head: true }),
      supabase.from('institutions').select('*', { count: 'exact', head: true }).eq('approvalStatus', 'PENDING'),
      supabase.from('institutions').select('*', { count: 'exact', head: true }).eq('approvalStatus', 'SUSPENDED'),
      supabase.from('students').select('*', { count: 'exact', head: true }),
      supabase.from('certificates').select('*', { count: 'exact', head: true }),
      supabase.from('certificates').select('*', { count: 'exact', head: true }).eq('certificateStatus', 'VERIFIED'),
      supabase.from('certificates').select('*', { count: 'exact', head: true }).eq('certificateStatus', 'REVOKED'),
      supabase.from('verification_logs').select('*', { count: 'exact', head: true }),
      supabase.from('verification_logs').select('*', { count: 'exact', head: true }).eq('verificationResult', 'INVALID'),
      supabase
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .in('action', ['LOGIN_FAILED', 'LOGIN_BLOCKED_LOCKED']),
      supabase
        .from('audit_logs')
        .select('*')
        .in('action', ['LOGIN_FAILED', 'LOGIN_BLOCKED_LOCKED', 'CERT_VERIFY_INVALID'])
        .order('timestamp', { ascending: false })
        .limit(15),
    ]);

    res.json({
      metrics: {
        totalInstitutions: totalInst.count || 0,
        pendingInstitutions: pendInst.count || 0,
        suspendedInstitutions: suspInst.count || 0,
        totalStudents: totalStu.count || 0,
        totalCertificates: totalCert.count || 0,
        verifiedCertificates: verCert.count || 0,
        revokedCertificates: revCert.count || 0,
        totalVerifications: totalVer.count || 0,
        invalidVerifications: invVer.count || 0,
        failedLoginsCount: failLog.count || 0,
      },
      suspiciousActivities: recentSus.data || [],
    });
  } catch (err) {
    next(err);
  }
};

exports.listInstitutions = async (req, res, next) => {
  try {
    const { status, type, search } = req.query;
    let query = supabase.from('institutions').select('*').order('createdAt', { ascending: false });
    if (status) query = query.eq('approvalStatus', status);
    if (type) query = query.eq('institutionType', type);
    if (search) {
      query = query.or(
        `institutionName.ilike.%${search}%,institutionId.ilike.%${search}%,officialEmail.ilike.%${search}%`
      );
    }
    const { data, error } = await query;
    if (error) throw error;
    res.json({ institutions: data || [] });
  } catch (err) {
    next(err);
  }
};

exports.createInstitution = async (req, res, next) => {
  try {
    const institutionName = cleanString(req.body.institutionName, 180);
    const institutionType = req.body.institutionType === 'UNIVERSITY' ? 'UNIVERSITY' : 'COLLEGE';
    const universityId = cleanString(req.body.universityId, 60) || null;
    const universityName = cleanString(req.body.universityName, 180);
    const accreditationDetails = cleanString(req.body.accreditationDetails, 240);
    const officialEmail = cleanString(req.body.officialEmail, 160).toLowerCase();
    const address = cleanString(req.body.address, 300);

    if (!institutionName || !isValidEmail(officialEmail) || !address) {
      return res.status(400).json({ message: 'Institution name, valid email, and address are required.' });
    }

    let resolvedUniversityName = universityName;
    if (institutionType === 'COLLEGE' && universityId) {
      const { data: uni } = await supabase
        .from('institutions')
        .select('*')
        .eq('institutionId', universityId)
        .eq('institutionType', 'UNIVERSITY')
        .maybeSingle();
      if (!uni) {
        return res.status(400).json({ message: 'Referenced University ID does not exist.' });
      }
      resolvedUniversityName = uni.institutionName;
    }

    const institutionId = await generateEntityId('INST', 'INSTITUTION');
    const { data: inst, error } = await supabase
      .from('institutions')
      .insert({
        institutionId,
        institutionName,
        institutionType,
        universityId: institutionType === 'UNIVERSITY' ? institutionId : universityId,
        universityName: institutionType === 'UNIVERSITY' ? institutionName : resolvedUniversityName,
        accreditationDetails,
        officialEmail,
        address,
        approvalStatus: 'APPROVED',
      })
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'INSTITUTION_CREATED',
      targetId: institutionId,
      actionDescription: `Super Admin created and approved ${institutionType} "${institutionName}" (${institutionId})`,
    });

    res.status(201).json({ institution: inst });
  } catch (err) {
    next(err);
  }
};

exports.updateInstitutionStatus = async (req, res, next) => {
  try {
    const { institutionId } = req.params;
    const { approvalStatus, universityId, permissions } = req.body;
    const validStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'];

    const { data: inst } = await supabase
      .from('institutions')
      .select('*')
      .eq('institutionId', institutionId)
      .maybeSingle();
    if (!inst) {
      return res.status(404).json({ message: 'Institution not found.' });
    }

    const updates = {};
    if (approvalStatus) {
      if (!validStatuses.includes(approvalStatus)) {
        return res.status(400).json({ message: 'Invalid approval status.' });
      }
      updates.approvalStatus = approvalStatus;
    }

    if (universityId !== undefined && inst.institutionType === 'COLLEGE') {
      if (universityId) {
        const { data: uni } = await supabase
          .from('institutions')
          .select('*')
          .eq('institutionId', universityId)
          .eq('institutionType', 'UNIVERSITY')
          .maybeSingle();
        if (!uni) {
          return res.status(400).json({ message: 'Affiliated University ID not found.' });
        }
        updates.universityId = uni.institutionId;
        updates.universityName = uni.institutionName;
      } else {
        updates.universityId = null;
      }
    }

    if (permissions && typeof permissions === 'object') {
      updates.permissions = {
        canIssueCertificates: Boolean(permissions.canIssueCertificates ?? inst.permissions?.canIssueCertificates),
        canModifyCertificates: Boolean(permissions.canModifyCertificates ?? inst.permissions?.canModifyCertificates),
        canRevokeCertificates: Boolean(permissions.canRevokeCertificates ?? inst.permissions?.canRevokeCertificates),
        requiresUniversityApproval: Boolean(
          permissions.requiresUniversityApproval ?? inst.permissions?.requiresUniversityApproval
        ),
      };
    }

    const { data: updated, error } = await supabase
      .from('institutions')
      .update(updates)
      .eq('institutionId', institutionId)
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'INSTITUTION_UPDATED',
      targetId: institutionId,
      actionDescription: `Updated institution ${institutionId} status=${updated.approvalStatus} permissions=${JSON.stringify(
        updated.permissions
      )}`,
    });

    res.json({ message: 'Institution updated successfully.', institution: updated });
  } catch (err) {
    next(err);
  }
};

exports.listAdminAccounts = async (_req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('userId, fullName, email, role, institutionId, accountStatus, createdAt')
      .in('role', ['COLLEGE_ADMIN', 'UNIVERSITY_ADMIN', 'SUPER_ADMIN'])
      .order('createdAt', { ascending: false });
    if (error) throw error;
    res.json({ admins: data || [] });
  } catch (err) {
    next(err);
  }
};

exports.createInstitutionAdmin = async (req, res, next) => {
  try {
    const fullName = cleanString(req.body.fullName, 120);
    const email = cleanString(req.body.email, 160).toLowerCase();
    const role = req.body.role;
    const institutionId = cleanString(req.body.institutionId, 60);
    const password = req.body.password;

    if (!['COLLEGE_ADMIN', 'UNIVERSITY_ADMIN'].includes(role)) {
      return res.status(400).json({ message: 'Role must be COLLEGE_ADMIN or UNIVERSITY_ADMIN.' });
    }
    if (!fullName || !isValidEmail(email) || !institutionId) {
      return res.status(400).json({ message: 'Full name, valid email, and institutionId are required.' });
    }

    const pwError = validatePasswordStrength(password);
    if (pwError) {
      return res.status(400).json({ message: pwError });
    }

    const { data: institution } = await supabase
      .from('institutions')
      .select('*')
      .eq('institutionId', institutionId)
      .maybeSingle();
    if (!institution) {
      return res.status(404).json({ message: 'Institution not found.' });
    }
    if (role === 'COLLEGE_ADMIN' && institution.institutionType !== 'COLLEGE') {
      return res.status(400).json({ message: 'College admins must be assigned to a COLLEGE institution.' });
    }
    if (role === 'UNIVERSITY_ADMIN' && institution.institutionType !== 'UNIVERSITY') {
      return res.status(400).json({ message: 'University admins must be assigned to a UNIVERSITY institution.' });
    }

    const { data: existing } = await supabase.from('users').select('userId').eq('email', email).maybeSingle();
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const userId = await generateEntityId('USR', 'USER');
    const passwordHash = await hashPassword(password);

    const { data: adminUser, error } = await supabase
      .from('users')
      .insert({
        userId,
        fullName,
        email,
        passwordHash,
        role,
        institutionId,
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
      })
      .select('userId, fullName, email, role, institutionId, accountStatus')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'ADMIN_ACCOUNT_CREATED',
      targetId: userId,
      actionDescription: `Super Admin created ${role} account ${userId} (${email}) for institution ${institutionId}`,
    });

    res.status(201).json({ admin: adminUser });
  } catch (err) {
    next(err);
  }
};

exports.updateAdminStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { accountStatus } = req.body;
    if (!['ACTIVE', 'SUSPENDED'].includes(accountStatus)) {
      return res.status(400).json({ message: 'Status must be ACTIVE or SUSPENDED.' });
    }
    if (userId === req.user.userId) {
      return res.status(400).json({ message: 'You cannot suspend your own Super Admin account.' });
    }

    const { data: user } = await supabase.from('users').select('userId').eq('userId', userId).maybeSingle();
    if (!user) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }

    await supabase.from('users').update({ accountStatus }).eq('userId', userId);

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'ADMIN_STATUS_UPDATED',
      targetId: userId,
      actionDescription: `Super Admin set account ${userId} status to ${accountStatus}`,
    });

    res.json({ message: 'Account status updated.', accountStatus });
  } catch (err) {
    next(err);
  }
};

exports.listAllStudents = async (req, res, next) => {
  try {
    const { search, institutionId } = req.query;
    let query = supabase.from('students').select('*').order('createdAt', { ascending: false }).limit(200);
    if (institutionId) query = query.eq('institutionId', institutionId);
    if (search) {
      query = query.or(`registrationNumber.ilike.%${search}%,fullName.ilike.%${search}%`);
    }
    const { data, error } = await query;
    if (error) throw error;
    res.json({ students: data || [] });
  } catch (err) {
    next(err);
  }
};

exports.listAllCertificates = async (req, res, next) => {
  try {
    const { status, search, institutionId } = req.query;
    let query = supabase.from('certificates').select('*').order('uploadDate', { ascending: false }).limit(200);
    if (status) query = query.eq('certificateStatus', status);
    if (institutionId) query = query.eq('institutionId', institutionId);
    if (search) {
      query = query.or(`certificateId.ilike.%${search}%,registrationNumber.ilike.%${search}%`);
    }
    const { data, error } = await query;
    if (error) throw error;
    res.json({ certificates: data || [] });
  } catch (err) {
    next(err);
  }
};

exports.getVerificationLogs = async (req, res, next) => {
  try {
    const { result, search } = req.query;
    let query = supabase.from('verification_logs').select('*').order('timestamp', { ascending: false }).limit(200);
    if (result) query = query.eq('verificationResult', result);
    if (search) {
      query = query.or(`certificateId.ilike.%${search}%,registrationNumber.ilike.%${search}%,companyName.ilike.%${search}%`);
    }
    const { data, error } = await query;
    if (error) throw error;
    res.json({ verificationLogs: data || [] });
  } catch (err) {
    next(err);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const { action, search, role } = req.query;
    let query = supabase.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(300);
    if (action) query = query.eq('action', action);
    if (role) query = query.eq('actorRole', role);
    if (search) {
      query = query.or(`userId.ilike.%${search}%,certificateId.ilike.%${search}%,actionDescription.ilike.%${search}%`);
    }
    const { data, error } = await query;
    if (error) throw error;
    res.json({ auditLogs: data || [] });
  } catch (err) {
    next(err);
  }
};
