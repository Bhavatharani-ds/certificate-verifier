const fs = require('fs');
const config = require('../config/env');
const { supabase, checkSupabaseConnection } = require('../config/supabase');
const { hashPassword } = require('../utils/password');
const { computeSha256 } = require('../utils/crypto');
const { saveCertificateToPrivateStorage } = require('../middleware/upload');

function buildSamplePdfBuffer({ certificateId, studentName, registrationNumber, certificateType, institutionName, issueDate }) {
  const safeText = (s) => String(s).replace(/[()\\]/g, '\\$&');
  const lines = [
    'STUDENT CERTIFICATE VERIFICATION PORTAL (SCVP)',
    'OFFICIAL ACADEMIC CREDENTIAL RECORD (DEMO SAMPLE)',
    '---------------------------------------------------',
    `Certificate ID: ${safeText(certificateId)}`,
    `Certificate Type: ${safeText(certificateType)}`,
    `Student Name: ${safeText(studentName)}`,
    `Registration No: ${safeText(registrationNumber)}`,
    `Issuing Institution: ${safeText(institutionName)}`,
    `Issue Date: ${safeText(issueDate)}`,
    'Verified via SHA-256 Cryptographic Integrity Anchor',
  ];

  const textOps = lines
    .map((line, idx) => `BT /F1 ${idx === 0 ? 14 : 11} Tf 50 ${740 - idx * 24} Td (${line}) Tj ET`)
    .join('\n');

  const streamContent = `${textOps}\n`;
  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

async function seedDatabase() {
  await fs.promises.mkdir(config.storageDir, { recursive: true });
  await checkSupabaseConnection();

  // 1. Seed Institutions (upsert so re-running seed is idempotent)
  const { error: instErr } = await supabase.from('institutions').upsert(
    [
      {
        institutionId: 'INST-00001',
        institutionName: 'National Technical University',
        institutionType: 'UNIVERSITY',
        universityId: 'INST-00001',
        universityName: 'National Technical University',
        accreditationDetails: 'UGC & NAAC A+ Accredited Statutory University',
        officialEmail: 'registrar@ntu.edu',
        address: 'University Enclave, Sector 14, New Delhi 110001',
        approvalStatus: 'APPROVED',
        isDemoInstitution: true,
      },
      {
        institutionId: 'INST-00002',
        institutionName: 'St. Xavier College of Engineering',
        institutionType: 'COLLEGE',
        universityId: 'INST-00001',
        universityName: 'National Technical University',
        accreditationDetails: 'AICTE Approved & NBA Accredited Engineering College',
        officialEmail: 'principal@stxavier.edu',
        address: '42 Academic Avenue, Bengaluru 560001',
        approvalStatus: 'APPROVED',
        isDemoInstitution: true,
      },
      {
        institutionId: 'INST-00003',
        institutionName: 'Horizon Institute of Science & Technology',
        institutionType: 'COLLEGE',
        universityId: 'INST-00001',
        universityName: 'National Technical University',
        accreditationDetails: 'AICTE Approved Autonomous Institution',
        officialEmail: 'dean@horizon.edu',
        address: '108 Knowledge Park, Pune 411001',
        approvalStatus: 'APPROVED',
        isDemoInstitution: true,
      },
      {
        institutionId: 'INST-00004',
        institutionName: 'Meridian Polytechnic College',
        institutionType: 'COLLEGE',
        universityId: 'INST-00001',
        universityName: 'National Technical University',
        accreditationDetails: 'State Board Technical Education Applicant',
        officialEmail: 'office@meridianpoly.edu',
        address: '77 Industrial Road, Chennai 600001',
        approvalStatus: 'PENDING',
        isDemoInstitution: true,
      },
    ],
    { onConflict: 'institutionId' }
  );
  if (instErr) throw instErr;

  // 2. Seed Users across all 5 roles
  const [
    superAdminHash,
    uniAdminHash,
    collegeAdmin1Hash,
    collegeAdmin2Hash,
    companyHash,
    student1Hash,
    student2TempHash,
    student3TempHash,
  ] = await Promise.all([
    hashPassword('Admin@SCVP2026!'),
    hashPassword('UniAdmin@2026!'),
    hashPassword('College@2026!'),
    hashPassword('Horizon@2026!'),
    hashPassword('Company@2026!'),
    hashPassword('Student@2026!'),
    hashPassword('Priya Nair'),
    hashPassword('Rohan Verma'),
  ]);

  const { error: usrErr } = await supabase.from('users').upsert(
    [
      {
        userId: 'USR-00001',
        fullName: 'Dr. Vikramaditya Rao',
        email: 'superadmin@scvp.edu',
        passwordHash: superAdminHash,
        role: 'SUPER_ADMIN',
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
        isDemoAccount: true,
      },
      {
        userId: 'USR-00002',
        fullName: 'Prof. Meera Deshmukh',
        email: 'uniadmin@ntu.edu',
        passwordHash: uniAdminHash,
        role: 'UNIVERSITY_ADMIN',
        institutionId: 'INST-00001',
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
        isDemoAccount: true,
      },
      {
        userId: 'USR-00003',
        fullName: 'Dr. Rajesh Kulkarni',
        email: 'collegeadmin@stxavier.edu',
        passwordHash: collegeAdmin1Hash,
        role: 'COLLEGE_ADMIN',
        institutionId: 'INST-00002',
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
        isDemoAccount: true,
      },
      {
        userId: 'USR-00004',
        fullName: 'Dr. Anita Menon',
        email: 'admin@horizon.edu',
        passwordHash: collegeAdmin2Hash,
        role: 'COLLEGE_ADMIN',
        institutionId: 'INST-00003',
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
        isDemoAccount: true,
      },
      {
        userId: 'USR-00005',
        fullName: 'Siddharth Kapoor',
        email: 'hr@apexglobal.com',
        companyName: 'Apex Global Technologies Pvt. Ltd.',
        passwordHash: companyHash,
        role: 'COMPANY',
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
        isDemoAccount: true,
      },
      {
        userId: 'USR-00006',
        fullName: 'Aarav Sharma',
        email: 'aarav.sharma@stxavier.edu',
        registrationNumber: 'STU2026001',
        passwordHash: student1Hash,
        role: 'STUDENT',
        institutionId: 'INST-00002',
        accountStatus: 'ACTIVE',
        mustChangePassword: false,
        isDemoAccount: true,
      },
      {
        userId: 'USR-00007',
        fullName: 'Priya Nair',
        email: 'priya.nair@stxavier.edu',
        registrationNumber: 'STU2026002',
        passwordHash: student2TempHash,
        role: 'STUDENT',
        institutionId: 'INST-00002',
        accountStatus: 'ACTIVE',
        mustChangePassword: true,
        isDemoAccount: true,
      },
      {
        userId: 'USR-00008',
        fullName: 'Rohan Verma',
        email: 'rohan.verma@horizon.edu',
        registrationNumber: 'STU2026003',
        passwordHash: student3TempHash,
        role: 'STUDENT',
        institutionId: 'INST-00003',
        accountStatus: 'ACTIVE',
        mustChangePassword: true,
        isDemoAccount: true,
      },
    ],
    { onConflict: 'userId' }
  );
  if (usrErr) throw usrErr;

  // 3. Seed Students
  const { error: stuErr } = await supabase.from('students').upsert(
    [
      {
        studentId: 'STU-00001',
        registrationNumber: 'STU2026001',
        fullName: 'Aarav Sharma',
        dateOfBirth: '2004-05-18',
        department: 'Computer Science & Engineering',
        course: 'B.Tech in Computer Science',
        institutionId: 'INST-00002',
        universityId: 'INST-00001',
        admissionYear: 2022,
        graduationYear: 2026,
        email: 'aarav.sharma@stxavier.edu',
        mobileNumber: '+91-9876543210',
        isDemoStudent: true,
      },
      {
        studentId: 'STU-00002',
        registrationNumber: 'STU2026002',
        fullName: 'Priya Nair',
        dateOfBirth: '2004-09-12',
        department: 'Electronics & Communication',
        course: 'B.Tech in Electronics',
        institutionId: 'INST-00002',
        universityId: 'INST-00001',
        admissionYear: 2022,
        graduationYear: 2026,
        email: 'priya.nair@stxavier.edu',
        mobileNumber: '+91-9876543211',
        isDemoStudent: true,
      },
      {
        studentId: 'STU-00003',
        registrationNumber: 'STU2026003',
        fullName: 'Rohan Verma',
        dateOfBirth: '2003-11-23',
        department: 'Information Technology',
        course: 'B.Tech in Information Technology',
        institutionId: 'INST-00003',
        universityId: 'INST-00001',
        admissionYear: 2021,
        graduationYear: 2025,
        email: 'rohan.verma@horizon.edu',
        mobileNumber: '+91-9876543212',
        isDemoStudent: true,
      },
    ],
    { onConflict: 'studentId' }
  );
  if (stuErr) throw stuErr;

  // 4. Seed Certificates
  const certSpecs = [
    {
      certificateId: 'CERT-SC-2026-00001',
      studentId: 'STU-00001',
      studentName: 'Aarav Sharma',
      registrationNumber: 'STU2026001',
      certificateType: 'Degree Certificate',
      institutionId: 'INST-00002',
      institutionName: 'St. Xavier College of Engineering',
      universityId: 'INST-00001',
      issueDate: '2026-05-20',
      certificateStatus: 'VERIFIED',
      uploadedBy: 'USR-00003',
      verifiedBy: 'USR-00002',
      verifiedAt: '2026-05-21T10:00:00Z',
    },
    {
      certificateId: 'CERT-SC-2026-00002',
      studentId: 'STU-00001',
      studentName: 'Aarav Sharma',
      registrationNumber: 'STU2026001',
      certificateType: 'Consolidated Marksheet',
      institutionId: 'INST-00002',
      institutionName: 'St. Xavier College of Engineering',
      universityId: 'INST-00001',
      issueDate: '2026-05-25',
      certificateStatus: 'PENDING',
      uploadedBy: 'USR-00003',
      verifiedBy: null,
      verifiedAt: null,
    },
    {
      certificateId: 'CERT-SC-2026-00003',
      studentId: 'STU-00002',
      studentName: 'Priya Nair',
      registrationNumber: 'STU2026002',
      certificateType: 'Provisional Certificate',
      institutionId: 'INST-00002',
      institutionName: 'St. Xavier College of Engineering',
      universityId: 'INST-00001',
      issueDate: '2026-04-15',
      certificateStatus: 'REVOKED',
      uploadedBy: 'USR-00003',
      revocationReason: 'Superseded due to specialization correction in official university ledger.',
      revokedBy: 'USR-00003',
      revokedAt: '2026-04-20T14:30:00Z',
    },
    {
      certificateId: 'CERT-SC-2026-00004',
      studentId: 'STU-00003',
      studentName: 'Rohan Verma',
      registrationNumber: 'STU2026003',
      certificateType: 'Degree Certificate',
      institutionId: 'INST-00003',
      institutionName: 'Horizon Institute of Science & Technology',
      universityId: 'INST-00001',
      issueDate: '2025-06-10',
      certificateStatus: 'VERIFIED',
      uploadedBy: 'USR-00004',
      verifiedBy: 'USR-00002',
      verifiedAt: '2025-06-12T09:15:00Z',
    },
  ];

  const certDocs = [];
  for (const spec of certSpecs) {
    const pdfBuf = buildSamplePdfBuffer(spec);
    const originalFileHash = computeSha256(pdfBuf);
    const fileStorageReference = await saveCertificateToPrivateStorage(pdfBuf, '.pdf');

    certDocs.push({
      certificateId: spec.certificateId,
      studentId: spec.studentId,
      registrationNumber: spec.registrationNumber,
      certificateType: spec.certificateType,
      institutionId: spec.institutionId,
      universityId: spec.universityId,
      originalFileHash,
      fileStorageReference,
      originalFileName: `${spec.certificateId.toLowerCase()}.pdf`,
      mimeType: 'application/pdf',
      fileSize: pdfBuf.length,
      issueDate: new Date(spec.issueDate).toISOString(),
      uploadDate: new Date().toISOString(),
      certificateStatus: spec.certificateStatus,
      versionNumber: 1,
      uploadedBy: spec.uploadedBy,
      verifiedBy: spec.verifiedBy || null,
      verifiedAt: spec.verifiedAt || null,
      revocationReason: spec.revocationReason || null,
      revokedBy: spec.revokedBy || null,
      revokedAt: spec.revokedAt || null,
      isDemoRecord: true,
    });
  }

  const { error: certErr } = await supabase.from('certificates').upsert(certDocs, { onConflict: 'certificateId' });
  if (certErr) throw certErr;

  // 5. Seed Consent, Verification Logs, Audit Logs, and Counters
  await supabase.from('consent_requests').upsert(
    {
      consentId: 'CNS-00001',
      studentId: 'STU-00001',
      registrationNumber: 'STU2026001',
      companyId: 'USR-00005',
      companyName: 'Apex Global Technologies Pvt. Ltd.',
      purpose: 'Graduate Software Engineer Background Verification',
      status: 'PENDING',
    },
    { onConflict: 'consentId' }
  );

  await supabase.from('verification_logs').upsert(
    [
      {
        verificationId: 'VER-00001',
        certificateId: 'CERT-SC-2026-00001',
        registrationNumber: 'STU2026001',
        companyId: 'USR-00005',
        companyName: 'Apex Global Technologies Pvt. Ltd.',
        verificationResult: 'VERIFIED',
        hashChecked: true,
        submittedFileHash: certDocs[0].originalFileHash,
        IPAddress: '127.0.0.1',
        timestamp: new Date(Date.now() - 3600 * 1000).toISOString(),
      },
      {
        verificationId: 'VER-00002',
        certificateId: 'CERT-SC-2026-00003',
        registrationNumber: 'STU2026002',
        companyId: 'USR-00005',
        companyName: 'Apex Global Technologies Pvt. Ltd.',
        verificationResult: 'REVOKED',
        hashChecked: false,
        IPAddress: '127.0.0.1',
        timestamp: new Date(Date.now() - 1800 * 1000).toISOString(),
      },
    ],
    { onConflict: 'verificationId' }
  );

  await supabase.from('audit_logs').upsert(
    [
      {
        logId: 'LOG-00001',
        userId: 'USR-00001',
        actorRole: 'SUPER_ADMIN',
        action: 'SYSTEM_SEEDED',
        timestamp: new Date(Date.now() - 7200 * 1000).toISOString(),
        IPAddress: '127.0.0.1',
        actionDescription: 'Initialized SCVP demo institutions, roles, students, and sample cryptographic certificates',
      },
      {
        logId: 'LOG-00002',
        userId: 'USR-00003',
        actorRole: 'COLLEGE_ADMIN',
        action: 'CERT_UPLOADED',
        certificateId: 'CERT-SC-2026-00001',
        targetId: 'STU-00001',
        timestamp: new Date(Date.now() - 5400 * 1000).toISOString(),
        IPAddress: '127.0.0.1',
        actionDescription: `Uploaded Degree Certificate (CERT-SC-2026-00001) for STU2026001 [SHA-256: ${certDocs[0].originalFileHash.slice(0, 16)}...]`,
      },
      {
        logId: 'LOG-00003',
        userId: 'USR-00003',
        actorRole: 'COLLEGE_ADMIN',
        action: 'CERT_REVOKED',
        certificateId: 'CERT-SC-2026-00003',
        targetId: 'STU-00002',
        timestamp: new Date(Date.now() - 3600 * 1000).toISOString(),
        IPAddress: '127.0.0.1',
        actionDescription: 'Revoked CERT-SC-2026-00003 due to specialization correction',
      },
    ],
    { onConflict: 'logId', ignoreDuplicates: true }
  );

  await supabase.from('counters').upsert(
    [
      { _id: 'INSTITUTION', seq: 4 },
      { _id: 'USER', seq: 8 },
      { _id: 'STUDENT', seq: 3 },
      { _id: 'CERT_2026', seq: 4 },
      { _id: 'CONSENT', seq: 1 },
      { _id: 'VERIFICATION_LOG', seq: 2 },
      { _id: 'AUDIT_LOG', seq: 3 },
      { _id: 'SUPPORT_TICKET', seq: 0 },
    ],
    { onConflict: '_id' }
  );

  return { certDocs };
}

if (require.main === module) {
  (async () => {
    try {
      await seedDatabase();
      console.log('[SCVP] Supabase demo database seeded successfully.');
      process.exit(0);
    } catch (err) {
      console.error('[SCVP] Seed failed:', err.message || err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase, buildSamplePdfBuffer };
