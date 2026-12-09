-- Student Certificate Verification Portal (SCVP) - Supabase PostgreSQL Schema
-- Run this SQL in your Supabase Project -> SQL Editor

-- Private object storage for certificate files (used by Vercel deployments)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'certificates',
  'certificates',
  FALSE,
  5242880,
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET public = FALSE,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1. Counters table + atomic sequence RPC
CREATE TABLE IF NOT EXISTS counters (
  _id TEXT PRIMARY KEY,
  seq INTEGER NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION get_next_sequence(counter_name TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  next_val INTEGER;
BEGIN
  INSERT INTO counters (_id, seq)
  VALUES (counter_name, 1)
  ON CONFLICT (_id)
  DO UPDATE SET seq = counters.seq + 1
  RETURNING seq INTO next_val;
  RETURN next_val;
END;
$$;

-- 2. Institutions
CREATE TABLE IF NOT EXISTS institutions (
  "institutionId" TEXT PRIMARY KEY,
  "institutionName" TEXT NOT NULL,
  "institutionType" TEXT NOT NULL CHECK ("institutionType" IN ('COLLEGE', 'UNIVERSITY')),
  "universityId" TEXT,
  "universityName" TEXT DEFAULT '',
  "accreditationDetails" TEXT DEFAULT '',
  "officialEmail" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "approvalStatus" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("approvalStatus" IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')),
  "permissions" JSONB NOT NULL DEFAULT '{"canIssueCertificates": true, "canModifyCertificates": true, "canRevokeCertificates": true, "requiresUniversityApproval": false}'::jsonb,
  "isDemoInstitution" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Users
CREATE TABLE IF NOT EXISTS users (
  "userId" TEXT PRIMARY KEY,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "registrationNumber" TEXT UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "role" TEXT NOT NULL CHECK ("role" IN ('SUPER_ADMIN', 'COLLEGE_ADMIN', 'UNIVERSITY_ADMIN', 'STUDENT', 'COMPANY')),
  "institutionId" TEXT,
  "companyName" TEXT,
  "accountStatus" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("accountStatus" IN ('ACTIVE', 'SUSPENDED', 'PENDING', 'LOCKED')),
  "mustChangePassword" BOOLEAN NOT NULL DEFAULT FALSE,
  "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
  "lockUntil" TIMESTAMPTZ,
  "lastLoginAt" TIMESTAMPTZ,
  "resetPasswordTokenHash" TEXT,
  "resetPasswordExpiresAt" TIMESTAMPTZ,
  "isDemoAccount" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Students
CREATE TABLE IF NOT EXISTS students (
  "studentId" TEXT PRIMARY KEY,
  "registrationNumber" TEXT NOT NULL UNIQUE,
  "fullName" TEXT NOT NULL,
  "dateOfBirth" DATE NOT NULL,
  "department" TEXT NOT NULL,
  "course" TEXT NOT NULL,
  "institutionId" TEXT NOT NULL,
  "universityId" TEXT NOT NULL,
  "admissionYear" INTEGER NOT NULL,
  "graduationYear" INTEGER NOT NULL,
  "email" TEXT NOT NULL,
  "mobileNumber" TEXT NOT NULL,
  "isDemoStudent" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Certificates
CREATE TABLE IF NOT EXISTS certificates (
  "certificateId" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL,
  "registrationNumber" TEXT NOT NULL,
  "certificateType" TEXT NOT NULL,
  "institutionId" TEXT NOT NULL,
  "universityId" TEXT NOT NULL,
  "originalFileHash" TEXT NOT NULL CHECK ("originalFileHash" ~ '^[a-f0-9]{64}$'),
  "fileStorageReference" TEXT NOT NULL,
  "originalFileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL,
  "issueDate" TIMESTAMPTZ NOT NULL,
  "uploadDate" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "certificateStatus" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("certificateStatus" IN ('VERIFIED', 'PENDING', 'REVOKED')),
  "versionNumber" INTEGER NOT NULL DEFAULT 1,
  "uploadedBy" TEXT NOT NULL,
  "verifiedBy" TEXT,
  "verifiedAt" TIMESTAMPTZ,
  "revocationReason" TEXT,
  "revokedBy" TEXT,
  "revokedAt" TIMESTAMPTZ,
  "versionHistory" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "isDemoRecord" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent hard deletion of official certificates
CREATE OR REPLACE FUNCTION prevent_certificate_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Official certificate records cannot be deleted. Revoke the certificate instead.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_certificate_delete ON certificates;
CREATE TRIGGER trg_prevent_certificate_delete
BEFORE DELETE ON certificates
FOR EACH ROW EXECUTE FUNCTION prevent_certificate_delete();

-- 6. Audit Logs (Immutable)
CREATE TABLE IF NOT EXISTS audit_logs (
  "logId" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "actorRole" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "certificateId" TEXT,
  "targetId" TEXT,
  "timestamp" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "IPAddress" TEXT NOT NULL,
  "actionDescription" TEXT NOT NULL,
  "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are immutable and cannot be modified or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON audit_logs;
CREATE TRIGGER trg_prevent_audit_log_mutation
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

-- 7. Verification Logs
CREATE TABLE IF NOT EXISTS verification_logs (
  "verificationId" TEXT PRIMARY KEY,
  "certificateId" TEXT NOT NULL,
  "registrationNumber" TEXT,
  "companyId" TEXT NOT NULL,
  "companyName" TEXT DEFAULT '',
  "verificationResult" TEXT NOT NULL CHECK ("verificationResult" IN ('VERIFIED', 'INVALID', 'REVOKED', 'PENDING')),
  "hashChecked" BOOLEAN NOT NULL DEFAULT FALSE,
  "submittedFileHash" TEXT,
  "IPAddress" TEXT DEFAULT '',
  "timestamp" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Student Consent Requests
CREATE TABLE IF NOT EXISTS consent_requests (
  "consentId" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL,
  "registrationNumber" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "companyName" TEXT NOT NULL,
  "purpose" TEXT DEFAULT 'Employment Background Verification',
  "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'APPROVED', 'REVOKED', 'REJECTED')),
  "respondedAt" TIMESTAMPTZ,
  "expiresAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("studentId", "companyId")
);

-- 9. Support Tickets
CREATE TABLE IF NOT EXISTS support_tickets (
  "ticketId" TEXT PRIMARY KEY,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "organization" TEXT DEFAULT '',
  "category" TEXT NOT NULL DEFAULT 'GENERAL',
  "subject" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN' CHECK ("status" IN ('OPEN', 'IN_REVIEW', 'RESOLVED')),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO service_role;
