const { supabase } = require('../config/supabase');
const { detectFileSignature } = require('../middleware/upload');
const { computeSha256, timingSafeEqualHex, generateEntityId } = require('../utils/crypto');
const { recordAuditLog, extractClientIp } = require('../utils/audit');
const { cleanString } = require('../middleware/validate');

exports.searchRecords = async (req, res, next) => {
  try {
    const registrationNumber = cleanString(req.query.registrationNumber, 40).toUpperCase();
    const certificateId = cleanString(req.query.certificateId, 50).toUpperCase();

    if (!registrationNumber && !certificateId) {
      return res.status(400).json({ message: 'Provide registrationNumber or certificateId to search.' });
    }

    let student = null;
    let certificates = [];

    if (certificateId) {
      const { data: cert } = await supabase
        .from('certificates')
        .select('*')
        .eq('certificateId', certificateId)
        .maybeSingle();
      if (cert) {
        certificates = [cert];
        const { data: stu } = await supabase
          .from('students')
          .select('*')
          .eq('registrationNumber', cert.registrationNumber)
          .maybeSingle();
        student = stu;
      }
    } else if (registrationNumber) {
      const { data: stu } = await supabase
        .from('students')
        .select('*')
        .eq('registrationNumber', registrationNumber)
        .maybeSingle();
      student = stu;
      if (student) {
        const { data: certs } = await supabase
          .from('certificates')
          .select('*')
          .eq('registrationNumber', registrationNumber)
          .order('issueDate', { ascending: false });
        certificates = certs || [];
      }
    }

    if (!student) {
      return res.status(404).json({
        message: 'No matching official student or certificate record found.',
      });
    }

    const [colRes, uniRes, conRes] = await Promise.all([
      supabase.from('institutions').select('*').eq('institutionId', student.institutionId).maybeSingle(),
      supabase.from('institutions').select('*').eq('institutionId', student.universityId).maybeSingle(),
      supabase
        .from('consent_requests')
        .select('*')
        .eq('registrationNumber', student.registrationNumber)
        .eq('companyId', req.user.userId)
        .maybeSingle(),
    ]);

    const college = colRes.data;
    const university = uniRes.data;
    const consent = conRes.data;

    const hasDetailedConsent = Boolean(
      consent &&
        consent.status === 'APPROVED' &&
        (!consent.expiresAt || new Date(consent.expiresAt).getTime() > Date.now())
    );

    const studentSummary = {
      fullName: student.fullName,
      registrationNumber: student.registrationNumber,
      department: student.department,
      course: student.course,
      admissionYear: student.admissionYear,
      graduationYear: student.graduationYear,
      institutionName: college?.institutionName || student.institutionId,
      universityName: university?.institutionName || college?.universityName || student.universityId,
      consentStatus: consent ? consent.status : 'NOT_REQUESTED',
      detailedRecordAvailable: hasDetailedConsent,
      ...(hasDetailedConsent
        ? {
            email: student.email,
            mobileNumber: student.mobileNumber,
            dateOfBirth: student.dateOfBirth,
          }
        : {}),
    };

    const certificateSummaries = certificates.map((c) => ({
      certificateId: c.certificateId,
      certificateType: c.certificateType,
      issueDate: c.issueDate,
      uploadDate: c.uploadDate,
      certificateStatus: c.certificateStatus,
      versionNumber: c.versionNumber,
      institutionId: c.institutionId,
      institutionName: college?.institutionName || c.institutionId,
      isDemoRecord: Boolean(c.isDemoRecord),
      hashPreview: `${c.originalFileHash.slice(0, 12)}...${c.originalFileHash.slice(-8)}`,
    }));

    res.json({
      student: studentSummary,
      certificates: certificateSummaries,
    });
  } catch (err) {
    next(err);
  }
};

exports.verifyCertificate = async (req, res, next) => {
  try {
    const certificateId = cleanString(req.body.certificateId || req.params.certificateId, 50).toUpperCase();
    const registrationNumber = cleanString(req.body.registrationNumber, 40).toUpperCase();
    const submittedHashInput = cleanString(req.body.submittedHash, 64).toLowerCase();

    if (!certificateId) {
      return res.status(400).json({ message: 'Certificate ID is required for verification.' });
    }

    const { data: cert } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificateId', certificateId)
      .maybeSingle();

    const companyName = req.user.companyName || req.user.fullName;

    let submittedFileHash = null;
    let hashChecked = false;
    let hashMatched = null;

    if (req.file && req.file.buffer) {
      const detected = detectFileSignature(req.file.buffer);
      if (!detected) {
        return res.status(400).json({
          message: 'Submitted verification file must be a valid PDF, JPG, or PNG.',
        });
      }
      submittedFileHash = computeSha256(req.file.buffer);
      hashChecked = true;
    } else if (submittedHashInput && /^[a-f0-9]{64}$/.test(submittedHashInput)) {
      submittedFileHash = submittedHashInput;
      hashChecked = true;
    }

    let verificationResult = 'INVALID';
    let reason = '';

    if (!cert) {
      verificationResult = 'INVALID';
      reason = 'Certificate ID does not exist in the official SCVP registry.';
    } else if (registrationNumber && cert.registrationNumber !== registrationNumber) {
      verificationResult = 'INVALID';
      reason = 'Registration number does not match the official certificate record.';
    } else if (cert.certificateStatus === 'REVOKED') {
      verificationResult = 'REVOKED';
      reason = cert.revocationReason || 'This certificate has been officially withdrawn by the issuing institution.';
    } else if (cert.certificateStatus === 'PENDING') {
      verificationResult = 'PENDING';
      reason = 'Certificate is registered but awaiting institutional/university approval.';
    } else if (hashChecked) {
      hashMatched = timingSafeEqualHex(submittedFileHash, cert.originalFileHash);
      if (hashMatched) {
        verificationResult = 'VERIFIED';
        reason = 'Certificate exists in the official database and its SHA-256 hash matches byte-for-byte.';
      } else {
        verificationResult = 'INVALID';
        reason =
          'SHA-256 hash mismatch! The submitted certificate file differs from the official institutional record (possible tampering).';
      }
    } else {
      verificationResult = 'VERIFIED';
      reason = 'Certificate ID and institutional record verified in the official SCVP database.';
    }

    const verificationId = await generateEntityId('VER', 'VERIFICATION_LOG');
    await supabase.from('verification_logs').insert({
      verificationId,
      certificateId,
      registrationNumber: registrationNumber || cert?.registrationNumber || null,
      companyId: req.user.userId,
      companyName,
      verificationResult,
      hashChecked,
      submittedFileHash,
      IPAddress: extractClientIp(req),
      timestamp: new Date().toISOString(),
    });

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: `CERT_VERIFY_${verificationResult}`,
      certificateId,
      actionDescription: `Company "${companyName}" verified ${certificateId} -> ${verificationResult} (hashChecked=${hashChecked})`,
    });

    let details = null;
    if (cert) {
      const [stuRes, colRes, uniRes] = await Promise.all([
        supabase.from('students').select('*').eq('registrationNumber', cert.registrationNumber).maybeSingle(),
        supabase.from('institutions').select('*').eq('institutionId', cert.institutionId).maybeSingle(),
        supabase.from('institutions').select('*').eq('institutionId', cert.universityId).maybeSingle(),
      ]);
      const student = stuRes.data;
      const college = colRes.data;
      const university = uniRes.data;

      details = {
        certificateId: cert.certificateId,
        certificateType: cert.certificateType,
        registrationNumber: cert.registrationNumber,
        studentName: student?.fullName || 'N/A',
        department: student?.department || 'N/A',
        course: student?.course || 'N/A',
        graduationYear: student?.graduationYear || 'N/A',
        institutionName: college?.institutionName || cert.institutionId,
        universityName: university?.institutionName || college?.universityName || cert.universityId,
        issueDate: cert.issueDate,
        uploadDate: cert.uploadDate,
        versionNumber: cert.versionNumber,
        officialStatus: cert.certificateStatus,
        officialHash: cert.originalFileHash,
        submittedFileHash,
        hashChecked,
        hashMatched,
        isDemoRecord: Boolean(cert.isDemoRecord),
      };
    }

    res.json({
      verificationId,
      verificationResult,
      reason,
      timestamp: new Date().toISOString(),
      details,
    });
  } catch (err) {
    next(err);
  }
};

exports.requestStudentConsent = async (req, res, next) => {
  try {
    const registrationNumber = cleanString(req.body.registrationNumber, 40).toUpperCase();
    const purpose = cleanString(req.body.purpose, 240) || 'Employment Background Verification';

    const { data: student } = await supabase
      .from('students')
      .select('*')
      .eq('registrationNumber', registrationNumber)
      .maybeSingle();

    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const { data: existing } = await supabase
      .from('consent_requests')
      .select('*')
      .eq('studentId', student.studentId)
      .eq('companyId', req.user.userId)
      .maybeSingle();

    let consent = existing;
    if (existing) {
      if (existing.status === 'APPROVED') {
        return res.json({ message: 'Student consent is already approved.', consent: existing });
      }
      const { data: updated } = await supabase
        .from('consent_requests')
        .update({ status: 'PENDING', purpose })
        .eq('consentId', existing.consentId)
        .select('*')
        .single();
      consent = updated;
    } else {
      const consentId = await generateEntityId('CNS', 'CONSENT');
      const { data: created, error } = await supabase
        .from('consent_requests')
        .insert({
          consentId,
          studentId: student.studentId,
          registrationNumber: student.registrationNumber,
          companyId: req.user.userId,
          companyName: req.user.companyName || req.user.fullName,
          purpose,
          status: 'PENDING',
        })
        .select('*')
        .single();
      if (error) throw error;
      consent = created;
    }

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'CONSENT_REQUESTED',
      targetId: student.studentId,
      actionDescription: `Company "${req.user.companyName || req.user.fullName}" requested detailed academic consent from ${registrationNumber}`,
    });

    res.status(201).json({
      message: 'Consent request sent to student. Detailed academic profile unlocks once approved.',
      consent,
    });
  } catch (err) {
    next(err);
  }
};

exports.getCompanyVerificationHistory = async (req, res, next) => {
  try {
    const { data: logs, error } = await supabase
      .from('verification_logs')
      .select('*')
      .eq('companyId', req.user.userId)
      .order('timestamp', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json({ verificationLogs: logs || [] });
  } catch (err) {
    next(err);
  }
};
