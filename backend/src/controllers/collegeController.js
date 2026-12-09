const { supabase } = require('../config/supabase');
const { hashPassword } = require('../utils/password');
const { computeSha256, generateCertificateId, generateEntityId } = require('../utils/crypto');
const {
  detectFileSignature,
  saveCertificateToPrivateStorage,
  readCertificateFromPrivateStorage,
} = require('../middleware/upload');
const { recordAuditLog } = require('../utils/audit');
const { cleanString, isValidEmail } = require('../middleware/validate');

const CERTIFICATE_TYPES = [
  'Degree Certificate',
  'Provisional Certificate',
  'Semester Marksheet',
  'Consolidated Marksheet',
  'Transfer Certificate',
  'Bonafide Certificate',
  'Migration Certificate',
];

exports.getCollegeDashboard = async (req, res, next) => {
  try {
    const institutionId = req.user.institutionId;
    const [stuRes, totalCertRes, verRes, penRes, revRes, recentRes] = await Promise.all([
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('institutionId', institutionId),
      supabase.from('certificates').select('*', { count: 'exact', head: true }).eq('institutionId', institutionId),
      supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .eq('institutionId', institutionId)
        .eq('certificateStatus', 'VERIFIED'),
      supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .eq('institutionId', institutionId)
        .eq('certificateStatus', 'PENDING'),
      supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .eq('institutionId', institutionId)
        .eq('certificateStatus', 'REVOKED'),
      supabase
        .from('certificates')
        .select('*')
        .eq('institutionId', institutionId)
        .order('uploadDate', { ascending: false })
        .limit(15),
    ]);

    res.json({
      institution: req.institution,
      metrics: {
        totalStudents: stuRes.count || 0,
        totalCertificates: totalCertRes.count || 0,
        verifiedCount: verRes.count || 0,
        pendingCount: penRes.count || 0,
        revokedCount: revRes.count || 0,
      },
      recentUploads: recentRes.data || [],
    });
  } catch (err) {
    next(err);
  }
};

exports.listCollegeStudents = async (req, res, next) => {
  try {
    const institutionId = req.user.institutionId;
    const { search } = req.query;
    let query = supabase
      .from('students')
      .select('*')
      .eq('institutionId', institutionId)
      .order('createdAt', { ascending: false });

    if (search) {
      query = query.or(
        `registrationNumber.ilike.%${search}%,fullName.ilike.%${search}%,department.ilike.%${search}%`
      );
    }

    const { data: students, error } = await query;
    if (error) throw error;
    res.json({ students: students || [] });
  } catch (err) {
    next(err);
  }
};

exports.registerStudent = async (req, res, next) => {
  try {
    const institution = req.institution;
    const registrationNumber = cleanString(req.body.registrationNumber, 40).toUpperCase();
    const fullName = cleanString(req.body.fullName, 120);
    const dateOfBirth = req.body.dateOfBirth;
    const department = cleanString(req.body.department, 120);
    const course = cleanString(req.body.course, 120);
    const admissionYear = Number(req.body.admissionYear);
    const graduationYear = Number(req.body.graduationYear);
    const email = cleanString(req.body.email, 160).toLowerCase();
    const mobileNumber = cleanString(req.body.mobileNumber, 25);

    if (
      !registrationNumber ||
      !fullName ||
      !dateOfBirth ||
      !department ||
      !course ||
      !Number.isInteger(admissionYear) ||
      !Number.isInteger(graduationYear) ||
      !isValidEmail(email) ||
      !mobileNumber
    ) {
      return res.status(400).json({ message: 'All student academic and contact fields are required.' });
    }

    if (graduationYear < admissionYear) {
      return res.status(400).json({ message: 'Graduation year cannot be earlier than admission year.' });
    }

    const { data: existingStudent } = await supabase
      .from('students')
      .select('studentId')
      .or(`registrationNumber.eq.${registrationNumber},email.eq.${email}`)
      .maybeSingle();

    if (existingStudent) {
      return res.status(409).json({
        message: 'A student with this registration number or email already exists.',
      });
    }

    const studentId = await generateEntityId('STU', 'STUDENT');
    const userId = await generateEntityId('USR', 'USER');
    const tempPasswordHash = await hashPassword(fullName);

    const { data: student, error: stuErr } = await supabase
      .from('students')
      .insert({
        studentId,
        registrationNumber,
        fullName,
        dateOfBirth,
        department,
        course,
        institutionId: institution.institutionId,
        universityId: institution.universityId || institution.institutionId,
        admissionYear,
        graduationYear,
        email,
        mobileNumber,
      })
      .select('*')
      .single();

    if (stuErr) throw stuErr;

    const { error: usrErr } = await supabase.from('users').insert({
      userId,
      fullName,
      email,
      registrationNumber,
      passwordHash: tempPasswordHash,
      role: 'STUDENT',
      institutionId: institution.institutionId,
      accountStatus: 'ACTIVE',
      mustChangePassword: true,
    });
    if (usrErr) throw usrErr;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'STUDENT_REGISTERED',
      targetId: studentId,
      actionDescription: `College ${institution.institutionId} registered student ${registrationNumber} (${fullName})`,
    });

    res.status(201).json({
      message: 'Student registered and portal account provisioned (initial password = student full name).',
      student,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { data: student } = await supabase
      .from('students')
      .select('*')
      .eq('studentId', studentId)
      .maybeSingle();

    if (!student) {
      return res.status(404).json({ message: 'Student record not found.' });
    }

    if (student.institutionId !== req.user.institutionId) {
      await recordAuditLog({
        req,
        userId: req.user.userId,
        actorRole: req.user.role,
        action: 'UNAUTHORIZED_STUDENT_MODIFICATION_BLOCKED',
        targetId: studentId,
        actionDescription: `College ${req.user.institutionId} attempted to modify student ${studentId} belonging to ${student.institutionId}`,
      });
      return res.status(403).json({
        message: 'Access denied: you cannot modify students from another institution.',
      });
    }

    const updates = {};
    const allowedFields = ['fullName', 'department', 'course', 'admissionYear', 'graduationYear', 'mobileNumber'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'admissionYear' || field === 'graduationYear') {
          updates[field] = Number(req.body[field]);
        } else {
          updates[field] = cleanString(String(req.body[field]), 150);
        }
      }
    }

    const { data: updated, error } = await supabase
      .from('students')
      .update(updates)
      .eq('studentId', studentId)
      .select('*')
      .single();

    if (error) throw error;

    if (updates.fullName) {
      await supabase
        .from('users')
        .update({ fullName: updates.fullName })
        .eq('registrationNumber', student.registrationNumber)
        .eq('role', 'STUDENT');
    }

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'STUDENT_UPDATED',
      targetId: studentId,
      actionDescription: `Updated academic profile for student ${student.registrationNumber}`,
    });

    res.json({ message: 'Student academic information updated.', student: updated });
  } catch (err) {
    next(err);
  }
};

exports.uploadCertificate = async (req, res, next) => {
  try {
    const institution = req.institution;
    if (institution.permissions && institution.permissions.canIssueCertificates === false) {
      return res.status(403).json({ message: 'Certificate issuance permission is disabled for your institution.' });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: 'Certificate file (PDF, JPG, or PNG) is required.' });
    }

    const detected = detectFileSignature(req.file.buffer);
    if (!detected) {
      return res.status(400).json({
        message: 'File signature validation failed. Only authentic PDF, JPG, or PNG files are accepted.',
      });
    }

    const registrationNumber = cleanString(req.body.registrationNumber, 40).toUpperCase();
    const certificateType = cleanString(req.body.certificateType, 80);
    const issueDate = req.body.issueDate;
    const requestedStatus = req.body.submissionMode === 'PENDING' ? 'PENDING' : 'VERIFIED';

    if (!registrationNumber || !CERTIFICATE_TYPES.includes(certificateType) || !issueDate) {
      return res.status(400).json({
        message: 'Valid registrationNumber, certificateType, and issueDate are required.',
      });
    }

    const { data: student } = await supabase
      .from('students')
      .select('*')
      .eq('registrationNumber', registrationNumber)
      .maybeSingle();

    if (!student) {
      return res.status(404).json({ message: 'Student not found for this registration number.' });
    }

    if (student.institutionId !== institution.institutionId) {
      await recordAuditLog({
        req,
        userId: req.user.userId,
        actorRole: req.user.role,
        action: 'UNAUTHORIZED_CERT_UPLOAD_BLOCKED',
        targetId: registrationNumber,
        actionDescription: `College ${institution.institutionId} blocked from uploading certificate for student ${registrationNumber} of ${student.institutionId}`,
      });
      return res.status(403).json({
        message: 'Access denied: you can only issue certificates for students enrolled at your institution.',
      });
    }

    const originalFileHash = computeSha256(req.file.buffer);
    const storageRef = await saveCertificateToPrivateStorage(req.file.buffer, detected.ext, detected.mimeType);
    const certificateId = await generateCertificateId(issueDate);

    const finalStatus =
      institution.permissions && institution.permissions.requiresUniversityApproval
        ? 'PENDING'
        : requestedStatus;

    const { data: cert, error } = await supabase
      .from('certificates')
      .insert({
        certificateId,
        studentId: student.studentId,
        registrationNumber: student.registrationNumber,
        certificateType,
        institutionId: institution.institutionId,
        universityId: institution.universityId || institution.institutionId,
        originalFileHash,
        fileStorageReference: storageRef,
        originalFileName: cleanString(req.file.originalname, 160),
        mimeType: detected.mimeType,
        fileSize: req.file.size,
        issueDate: new Date(issueDate).toISOString(),
        uploadDate: new Date().toISOString(),
        certificateStatus: finalStatus,
        versionNumber: 1,
        uploadedBy: req.user.userId,
        verifiedBy: finalStatus === 'VERIFIED' ? req.user.userId : null,
        verifiedAt: finalStatus === 'VERIFIED' ? new Date().toISOString() : null,
      })
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'CERT_UPLOADED',
      certificateId,
      targetId: student.studentId,
      actionDescription: `Uploaded ${certificateType} (${certificateId}) for ${student.registrationNumber} [SHA-256: ${originalFileHash.slice(
        0,
        16
      )}...]`,
    });

    const safeCert = { ...cert };
    delete safeCert.fileStorageReference;

    res.status(201).json({
      message: 'Certificate uploaded and cryptographically fingerprinted.',
      certificate: safeCert,
    });
  } catch (err) {
    next(err);
  }
};

exports.replaceCertificate = async (req, res, next) => {
  try {
    const institution = req.institution;
    if (institution.permissions && institution.permissions.canModifyCertificates === false) {
      return res.status(403).json({ message: 'Certificate modification is disabled for your institution.' });
    }

    const { certificateId } = req.params;
    const changeReason = cleanString(req.body.changeReason, 300) || 'Official institutional correction/re-issue';

    const { data: cert } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificateId', certificateId)
      .maybeSingle();

    if (!cert) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }

    if (cert.institutionId !== institution.institutionId) {
      await recordAuditLog({
        req,
        userId: req.user.userId,
        actorRole: req.user.role,
        action: 'UNAUTHORIZED_CERT_REPLACE_BLOCKED',
        certificateId,
        actionDescription: `College ${institution.institutionId} attempted to replace certificate ${certificateId} owned by ${cert.institutionId}`,
      });
      return res.status(403).json({
        message: 'Access denied: you cannot modify certificates belonging to another institution.',
      });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: 'Replacement certificate file is required.' });
    }

    const detected = detectFileSignature(req.file.buffer);
    if (!detected) {
      return res.status(400).json({ message: 'Invalid file signature. Only PDF, JPG, or PNG files are allowed.' });
    }

    const history = Array.isArray(cert.versionHistory) ? [...cert.versionHistory] : [];
    history.push({
      versionNumber: cert.versionNumber,
      originalFileHash: cert.originalFileHash,
      fileStorageReference: cert.fileStorageReference,
      originalFileName: cert.originalFileName,
      mimeType: cert.mimeType,
      fileSize: cert.fileSize,
      uploadedBy: cert.uploadedBy,
      uploadedAt: cert.uploadDate,
      certificateStatus: cert.certificateStatus,
      changeReason,
    });

    const newHash = computeSha256(req.file.buffer);
    const newStorageRef = await saveCertificateToPrivateStorage(req.file.buffer, detected.ext, detected.mimeType);
    const nextVersion = cert.versionNumber + 1;

    const { data: updated, error } = await supabase
      .from('certificates')
      .update({
        versionNumber: nextVersion,
        originalFileHash: newHash,
        fileStorageReference: newStorageRef,
        originalFileName: cleanString(req.file.originalname, 160),
        mimeType: detected.mimeType,
        fileSize: req.file.size,
        uploadDate: new Date().toISOString(),
        uploadedBy: req.user.userId,
        issueDate: req.body.issueDate ? new Date(req.body.issueDate).toISOString() : cert.issueDate,
        certificateStatus: cert.certificateStatus === 'REVOKED' ? 'PENDING' : cert.certificateStatus,
        versionHistory: history,
      })
      .eq('certificateId', certificateId)
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'CERT_REPLACED',
      certificateId,
      actionDescription: `Replaced certificate ${certificateId} (v${nextVersion}): ${changeReason}`,
    });

    const safeCert = { ...updated };
    delete safeCert.fileStorageReference;

    res.json({
      message: `Certificate updated to version ${nextVersion}. Previous version archived.`,
      certificate: safeCert,
    });
  } catch (err) {
    next(err);
  }
};

exports.revokeCertificate = async (req, res, next) => {
  try {
    const institution = req.institution;
    if (institution.permissions && institution.permissions.canRevokeCertificates === false) {
      return res.status(403).json({ message: 'Certificate revocation permission is disabled for your institution.' });
    }

    const { certificateId } = req.params;
    const reason = cleanString(req.body.reason, 300);
    if (!reason) {
      return res.status(400).json({ message: 'A formal revocation reason is required.' });
    }

    const { data: cert } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificateId', certificateId)
      .maybeSingle();

    if (!cert) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }
    if (cert.institutionId !== institution.institutionId) {
      return res.status(403).json({
        message: 'Access denied: only the issuing institution can revoke this certificate.',
      });
    }

    const { data: updated, error } = await supabase
      .from('certificates')
      .update({
        certificateStatus: 'REVOKED',
        revocationReason: reason,
        revokedBy: req.user.userId,
        revokedAt: new Date().toISOString(),
      })
      .eq('certificateId', certificateId)
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'CERT_REVOKED',
      certificateId,
      actionDescription: `College ${institution.institutionId} revoked ${certificateId}. Reason: ${reason}`,
    });

    res.json({ message: 'Certificate has been officially revoked.', certificate: updated });
  } catch (err) {
    next(err);
  }
};

exports.listCollegeCertificates = async (req, res, next) => {
  try {
    const institutionId = req.user.institutionId;
    const { status, search } = req.query;
    let query = supabase
      .from('certificates')
      .select('*')
      .eq('institutionId', institutionId)
      .order('uploadDate', { ascending: false });

    if (status) query = query.eq('certificateStatus', status);
    if (search) {
      query = query.or(
        `certificateId.ilike.%${search}%,registrationNumber.ilike.%${search}%,certificateType.ilike.%${search}%`
      );
    }

    const { data: certificates, error } = await query;
    if (error) throw error;
    res.json({ certificates: certificates || [] });
  } catch (err) {
    next(err);
  }
};

exports.getCollegeAuditHistory = async (req, res, next) => {
  try {
    const { data: certs } = await supabase
      .from('certificates')
      .select('certificateId')
      .eq('institutionId', req.user.institutionId);
    const certIds = (certs || []).map((c) => c.certificateId);

    let query = supabase.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(150);
    if (certIds.length > 0) {
      query = query.or(`userId.eq.${req.user.userId},certificateId.in.(${certIds.join(',')})`);
    } else {
      query = query.eq('userId', req.user.userId);
    }

    const { data: logs, error } = await query;
    if (error) throw error;
    res.json({ auditLogs: logs || [] });
  } catch (err) {
    next(err);
  }
};

exports.streamCollegeCertificateFile = async (req, res, next) => {
  try {
    const { certificateId } = req.params;
    const { data: cert } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificateId', certificateId)
      .maybeSingle();

    if (!cert) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }
    if (cert.institutionId !== req.user.institutionId) {
      return res.status(403).json({ message: 'Access denied to another institution’s certificate file.' });
    }

    const fileBuffer = await readCertificateFromPrivateStorage(cert.fileStorageReference);
    if (!fileBuffer) {
      return res.status(404).json({ message: 'Certificate file missing from secure storage.' });
    }

    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', cert.mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${cert.certificateId}-${cert.originalFileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(fileBuffer);
  } catch (err) {
    next(err);
  }
};
