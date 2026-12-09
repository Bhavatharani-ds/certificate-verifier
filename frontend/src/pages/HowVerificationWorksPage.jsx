import { Fingerprint, FileWarning, CheckCircle2, Ban, Clock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function HowVerificationWorksPage() {
  return (
    <div className="bg-white py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-bold text-navy-900">How Certificate Verification Works</h1>
          <p className="mt-3 text-base text-slate-600">
            Understanding SHA-256 cryptographic fingerprinting, institutional provenance, and real-time recruiter checks.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          <div className="card-formal p-6">
            <div className="flex items-start gap-4">
              <Fingerprint className="mt-1 h-7 w-7 shrink-0 text-navy-800" />
              <div>
                <h2 className="text-lg font-semibold text-navy-900">
                  1. Byte-Level SHA-256 Cryptographic Hashing
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  When an authorized college administrator uploads a PDF, JPG, or PNG certificate, SCVP validates the
                  file’s magic bytes and calculates a unique 64-character hexadecimal SHA-256 digest from the exact
                  file bytes—never from its filename. Even changing a single character, pixel, or metadata byte produces
                  a completely different hash.
                </p>
              </div>
            </div>
          </div>

          <div className="card-formal p-6">
            <div className="flex items-start gap-4">
              <ShieldAlert className="mt-1 h-7 w-7 shrink-0 text-navy-800" />
              <div>
                <h2 className="text-lg font-semibold text-navy-900">
                  2. Institutional Provenance &amp; Immutable Audit Trail
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  A hash alone only proves file integrity—it does not prove authority. SCVP pairs SHA-256 hashes with
                  strict Role-Based Access Control (RBAC) so only approved institutions can register official records,
                  preserve version histories upon corrections, and record immutable audit logs for every action.
                </p>
              </div>
            </div>
          </div>
        </div>

        <h2 className="mt-10 text-xl font-bold text-navy-900">Verification Result Definitions</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <CheckCircle2 className="h-5 w-5" />
              VERIFIED
            </div>
            <p className="mt-1.5 text-sm text-emerald-800">
              Certificate exists in the official institutional database, is active, and its SHA-256 hash matches the
              stored official hash byte-for-byte.
            </p>
          </div>

          <div className="rounded-lg border border-rose-200 bg-rose-50 p-5">
            <div className="flex items-center gap-2 font-bold text-rose-900">
              <FileWarning className="h-5 w-5" />
              INVALID
            </div>
            <p className="mt-1.5 text-sm text-rose-800">
              Certificate ID does not exist, does not match the student registration number, or the submitted file’s
              SHA-256 hash differs from the official record (tampered document).
            </p>
          </div>

          <div className="rounded-lg border border-rose-200 bg-rose-50 p-5">
            <div className="flex items-center gap-2 font-bold text-rose-900">
              <Ban className="h-5 w-5" />
              REVOKED
            </div>
            <p className="mt-1.5 text-sm text-rose-800">
              Certificate was previously issued but has been officially withdrawn by the issuing college or university.
            </p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <Clock className="h-5 w-5" />
              PENDING
            </div>
            <p className="mt-1.5 text-sm text-amber-800">
              Certificate has been uploaded by the college and is awaiting university or institutional approval.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/login/company" className="btn-primary">
            Verify a Certificate (Company Portal)
          </Link>
          <Link to="/verification/results" className="btn-secondary">
            Open Verification Checker
          </Link>
        </div>
      </div>
    </div>
  );
}
