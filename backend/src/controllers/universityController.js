const { supabase } = require('../config/supabase');
const { recordAuditLog } = require('../utils/audit');
const { cleanString } = require('../middleware/validate');

exports.getUniversityDashboard = async (req, res, next) => {
  try {
    const universityId = req.user.institutionId;
    const { data: affiliatedColleges, error: colErr } = await supabase
      .from('institutions')
      .select('*')
      .eq('universityId', universityId)
      .eq('institutionType', 'COLLEGE');

    if (colErr) throw colErr;
    const colleges = affiliatedColleges || [];

    const [stuRes, certRes, penRes, verRes, revRes, corrRes] = await Promise.all([
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('universityId', universityId),
      supabase.from('certificates').select('*', { count: 'exact', head: true }).eq('universityId', universityId),
      supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .eq('universityId', universityId)
        .eq('certificateStatus', 'PENDING'),
      supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .eq('universityId', universityId)
        .eq('certificateStatus', 'VERIFIED'),
      supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .eq('universityId', universityId)
        .eq('certificateStatus', 'REVOKED'),
      supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .eq('universityId', universityId)
        .gt('versionNumber', 1),
    ]);

    const institutionStats = await Promise.all(
      colleges.map(async (col) => {
        const [sC, cC, pC, rC] = await Promise.all([
          supabase.from('students').select('*', { count: 'exact', head: true }).eq('institutionId', col.institutionId),
          supabase
            .from('certificates')
            .select('*', { count: 'exact', head: true })
            .eq('institutionId', col.institutionId),
          supabase
            .from('certificates')
            .select('*', { count: 'exact', head: true })
            .eq('institutionId', col.institutionId)
            .eq('certificateStatus', 'PENDING'),
          supabase
            .from('certificates')
            .select('*', { count: 'exact', head: true })
            .eq('institutionId', col.institutionId)
            .eq('certificateStatus', 'REVOKED'),
        ]);
        return {
          institutionId: col.institutionId,
          institutionName: col.institutionName,
          approvalStatus: col.approvalStatus,
          students: sC.count || 0,
          certificates: cC.count || 0,
          pending: pC.count || 0,
          revoked: rC.count || 0,
        };
      })
    );

    res.json({
      university: req.institution,
      metrics: {
        affiliatedCollegesCount: colleges.length,
        totalStudents: stuRes.count || 0,
        totalCertificates: certRes.count || 0,
        pendingApprovals: penRes.count || 0,
        verifiedCertificates: verRes.count || 0,
        revokedCertificates: revRes.count || 0,
        correctionsCount: corrRes.count || 0,
      },
      affiliatedColleges: colleges,
      institutionStats,
    });
  } catch (err) {
    next(err);
  }
};

exports.listAffiliatedRecords = async (req, res, next) => {
  try {
    const universityId = req.user.institutionId;
    const { status, institutionId, search } = req.query;

    let certQuery = supabase
      .from('certificates')
      .select('*')
      .eq('universityId', universityId)
      .order('uploadDate', { ascending: false })
      .limit(200);

    if (status) certQuery = certQuery.eq('certificateStatus', status);
    if (institutionId) certQuery = certQuery.eq('institutionId', institutionId);
    if (search) {
      certQuery = certQuery.or(`certificateId.ilike.%${search}%,registrationNumber.ilike.%${search}%`);
    }

    const [certsRes, stusRes] = await Promise.all([
      certQuery,
      supabase.from('students').select('*').eq('universityId', universityId).order('createdAt', { ascending: false }).limit(200),
    ]);

    res.json({ certificates: certsRes.data || [], students: stusRes.data || [] });
  } catch (err) {
    next(err);
  }
};

exports.verifySubmission = async (req, res, next) => {
  try {
    const universityId = req.user.institutionId;
    const { certificateId } = req.params;
    const { decision, reason } = req.body;

    if (!['VERIFIED', 'REVOKED'].includes(decision)) {
      return res.status(400).json({ message: 'Decision must be VERIFIED or REVOKED.' });
    }

    const { data: cert } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificateId', certificateId)
      .maybeSingle();

    if (!cert) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }
    if (cert.universityId !== universityId) {
      return res.status(403).json({
        message: 'Access denied: this certificate does not belong to an affiliated college.',
      });
    }

    const updates =
      decision === 'VERIFIED'
        ? {
            certificateStatus: 'VERIFIED',
            verifiedBy: req.user.userId,
            verifiedAt: new Date().toISOString(),
          }
        : {
            certificateStatus: 'REVOKED',
            revocationReason: cleanString(reason, 300) || 'Rejected/Revoked during University verification',
            revokedBy: req.user.userId,
            revokedAt: new Date().toISOString(),
          };

    const { data: updated, error } = await supabase
      .from('certificates')
      .update(updates)
      .eq('certificateId', certificateId)
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: decision === 'VERIFIED' ? 'UNIVERSITY_CERT_APPROVED' : 'UNIVERSITY_CERT_REVOKED',
      certificateId,
      actionDescription: `University ${universityId} marked ${certificateId} as ${decision}`,
    });

    res.json({ message: `Certificate marked as ${decision}.`, certificate: updated });
  } catch (err) {
    next(err);
  }
};

exports.updateAffiliatedCollegeStatus = async (req, res, next) => {
  try {
    const universityId = req.user.institutionId;
    const { institutionId } = req.params;
    const { approvalStatus } = req.body;

    if (!['APPROVED', 'SUSPENDED'].includes(approvalStatus)) {
      return res.status(400).json({ message: 'University can set affiliated college status to APPROVED or SUSPENDED.' });
    }

    const { data: college } = await supabase
      .from('institutions')
      .select('*')
      .eq('institutionId', institutionId)
      .eq('universityId', universityId)
      .eq('institutionType', 'COLLEGE')
      .maybeSingle();

    if (!college) {
      return res.status(404).json({ message: 'Affiliated college not found under your university.' });
    }

    const { data: updated, error } = await supabase
      .from('institutions')
      .update({ approvalStatus })
      .eq('institutionId', institutionId)
      .select('*')
      .single();

    if (error) throw error;

    await recordAuditLog({
      req,
      userId: req.user.userId,
      actorRole: req.user.role,
      action: 'UNIVERSITY_COLLEGE_STATUS_CHANGED',
      targetId: institutionId,
      actionDescription: `University ${universityId} updated affiliated college ${institutionId} status to ${approvalStatus}`,
    });

    res.json({ message: 'Affiliated college status updated.', institution: updated });
  } catch (err) {
    next(err);
  }
};

exports.getUniversityCorrectionsAndAudit = async (req, res, next) => {
  try {
    const universityId = req.user.institutionId;
    const { data: certs } = await supabase
      .from('certificates')
      .select('certificateId')
      .eq('universityId', universityId);
    const certIds = (certs || []).map((c) => c.certificateId);

    const [corrRes, revRes, audRes] = await Promise.all([
      supabase
        .from('certificates')
        .select('*')
        .eq('universityId', universityId)
        .gt('versionNumber', 1)
        .order('uploadDate', { ascending: false }),
      supabase
        .from('certificates')
        .select('*')
        .eq('universityId', universityId)
        .eq('certificateStatus', 'REVOKED')
        .order('revokedAt', { ascending: false }),
      certIds.length > 0
        ? supabase
            .from('audit_logs')
            .select('*')
            .in('certificateId', certIds)
            .order('timestamp', { ascending: false })
            .limit(150)
        : Promise.resolve({ data: [] }),
    ]);

    res.json({
      corrections: corrRes.data || [],
      revocations: revRes.data || [],
      auditLogs: audRes.data || [],
    });
  } catch (err) {
    next(err);
  }
};
