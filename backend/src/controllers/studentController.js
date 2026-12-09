const { supabase } = require('../config/supabase');
const { readCertificateFromPrivateStorage } = require('../middleware/upload');
const { recordAuditLog } = require('../utils/audit');

exports.getStudentDashboard = async (req, res, next) => {
  try {
    const regNo = req.user.registrationNumber;
    const { data: student, error: stuErr } = await supabase
      .from('students')
      .select('*')
      .eq('registrationNumber', regNo)
      .maybeSingle();

    if (stuErr) throw stuErr;
    if (!student) {
      return res.status(404).json({ message: 'Student profile record not found.' });
    }

    const [collegeRes, uniRes, certsRes, consentRes] = await Promise.all([
      supabase.from('institutions').select('*').eq('institutionId', student.institutionId).maybeSingle(),
      supabase.from('institutions').select('*').eq('institutionId', student.universityId).maybeSingle(),
      supabase.from('certificates').select('*').eq('registrationNumber', regNo).order('uploadDate', { ascending: false }),
      supabase.from('consent_requests').select('*').eq('registrationNumber', regNo).order('createdAt', { ascending: false }),
    ]);

    res.json({
      profile: {
        ...student,
        collegeName: collegeRes.data ? collegeRes.data.institutionName : student.institutionId,
        universityName: uniRes.data
          ? uniRes.data.institutionName
          : collegeRes.data?.universityName || student.universityId,
      },
      certificates: certsRes.data || [],
      consentRequests: consentRes.data || [],
    });
  } catch (err) {
    next(err);
  }
};

exports.streamOwnCertificateFile = async (req, res, next) => {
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

    if (cert.registrationNumber !== req.user.registrationNumber) {
      await recordAuditLog({
        req,
        userId: req.user.userId,
        actorRole: req.user.role,
        action: 'UNAUTHORIZED_STUDENT_CERT_ACCESS',
        certificateId,
        actionDescription: `Student ${req.user.registrationNumber} attempted to access certificate ${certificateId}`,
      });
      return res.status(403).json({ message: 'Access denied: you can only view your own certificates.' });
    }

    const fileBuffer = await readCertificateFromPrivateStorage(cert.fileStorageReference);
    if (!fileBuffer) {
      return res.status(404).json({ message: 'Certificate file not found in secure storage.' });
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

exports.downloadVerifiedCertificateSummary = async (req, res, next) => {
  try {
    const { certificateId } = req.params;
    const { data: cert } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificateId', certificateId)
      .maybeSingle();

    if (!cert || cert.registrationNumber !== req.user.registrationNumber) {
      return res.status(403).json({ message: 'Certificate not found or access denied.' });
    }

    const [stuRes, colRes, uniRes] = await Promise.all([
      supabase.from('students').select('*').eq('registrationNumber', cert.registrationNumber).maybeSingle(),
      supabase.from('institutions').select('*').eq('institutionId', cert.institutionId).maybeSingle(),
      supabase.from('institutions').select('*').eq('institutionId', cert.universityId).maybeSingle(),
    ]);

    const student = stuRes.data;
    const college = colRes.data;
    const university = uniRes.data;

    const summary = {
      portal: 'Student Certificate Verification Portal (SCVP)',
      recordClassification: cert.isDemoRecord ? 'DEMO_RECORD' : 'OFFICIAL_INSTITUTIONAL_RECORD',
      certificateId: cert.certificateId,
      certificateType: cert.certificateType,
      certificateStatus: cert.certificateStatus,
      sha256Fingerprint: cert.originalFileHash,
      versionNumber: cert.versionNumber,
      issueDate: cert.issueDate,
      uploadDate: cert.uploadDate,
      student: {
        fullName: student?.fullName,
        registrationNumber: cert.registrationNumber,
        department: student?.department,
        course: student?.course,
        admissionYear: student?.admissionYear,
        graduationYear: student?.graduationYear,
      },
      issuingInstitution: college?.institutionName || cert.institutionId,
      affiliatedUniversity: university?.institutionName || college?.universityName || cert.universityId,
      generatedAt: new Date().toISOString(),
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificateId}-verified-details.json"`);
    res.send(JSON.stringify(summary, null, 2));
  } catch (err) {
    next(err);
  }
};

exports.respondToConsentRequest = async (req, res, next) => {
  try {
    const { consentId } = req.params;
    const { status } = req.body;
    if (!['APPROVED', 'REJECTED', 'REVOKED'].includes(status)) {
      return res.status(400).json({ message: 'Consent status must be APPROVED, REJECTED, or REVOKED.' });
    }

    const { data: consent } = await supabase
      .from('consent_requests')
      .select('*')
      .eq('consentId', consentId)
      .eq('registrationNumber', req.user.registrationNumber)
      .maybeSingle();

    if (!consent) {
      return res.status(404).json({ message: 'Consent request not found.' });
    }

    const updateFields = {
      status,
      respondedAt: new Date().toISOString(),
      ...(status === 'APPROVED' ? { expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() } : {}),
    };

    const { data: updated, error } = await supabase
      .from('consent_requests')
      .update(updateFields)
      .eq('consentId', consentId)
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: `STUDENT_CONSENT_${status}`,
      targetId: consent.companyId,
      actionDescription: `Student ${req.user.registrationNumber} set consent for ${consent.companyName} to ${status}`,
    });

    res.json({ message: `Consent updated to ${status}.`, consent: updated });
  } catch (err) {
    next(err);
  }
};
