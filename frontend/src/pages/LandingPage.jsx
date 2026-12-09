import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  UserCheck,
  Fingerprint,
  FileCheck2,
  Clock,
  Lock,
  SearchCheck,
  History,
  ArrowRight,
} from 'lucide-react';
import api from '../api/client';

export default function LandingPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/public/stats')
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-navy-200 bg-white px-3.5 py-1 text-xs font-semibold text-navy-800">
              <ShieldCheck className="h-4 w-4" />
              SHA-256 Cryptographic Credential Authentication
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-5xl">
              One Platform. Trusted Academic Credentials.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              A centralized and secure platform for authenticating student academic certificates and preventing
              fraudulent credential submissions.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Link to="/login/student" className="btn-primary w-full px-6 py-3 sm:w-auto">
                <UserCheck className="h-4 w-4" />
                Student Login
              </Link>
              <Link to="/login/college" className="btn-secondary w-full px-6 py-3 sm:w-auto">
                <Building2 className="h-4 w-4" />
                Institution Login
              </Link>
              <Link to="/login/company" className="btn-secondary w-full border-navy-800 text-navy-900 px-6 py-3 sm:w-auto">
                <SearchCheck className="h-4 w-4" />
                Company Verification
              </Link>
            </div>
          </div>

          {stats && (
            <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="card-formal p-4 text-center">
                <p className="text-2xl font-bold text-navy-900">{stats.institutions}</p>
                <p className="text-xs font-medium text-slate-500">Approved Institutions</p>
              </div>
              <div className="card-formal p-4 text-center">
                <p className="text-2xl font-bold text-navy-900">{stats.students}</p>
                <p className="text-xs font-medium text-slate-500">Registered Students</p>
              </div>
              <div className="card-formal p-4 text-center">
                <p className="text-2xl font-bold text-navy-900">{stats.certificates}</p>
                <p className="text-xs font-medium text-slate-500">Anchored Certificates</p>
              </div>
              <div className="card-formal p-4 text-center">
                <p className="text-2xl font-bold text-navy-900">{stats.verifications}</p>
                <p className="text-xs font-medium text-slate-500">Verifications Logged</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Three-Step Explanation */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">How SCVP Authenticates Credentials</h2>
            <p className="mt-2 text-sm text-slate-600">
              A standardized three-step cryptographic workflow connecting institutions, students, and recruiters.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <div className="card-formal p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-800 text-sm font-bold text-white">
                1
              </div>
              <h3 className="mt-4 text-lg font-semibold text-navy-900">
                Institutions upload authenticated certificates.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Authorized college administrators upload official PDF or image certificates directly into protected
                non-public institutional storage.
              </p>
            </div>

            <div className="card-formal p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-800 text-sm font-bold text-white">
                2
              </div>
              <h3 className="mt-4 text-lg font-semibold text-navy-900">
                The system generates a unique certificate ID and SHA-256 fingerprint.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                The backend computes a 64-character SHA-256 hash from the exact file bytes and binds it to an official
                certificate ID and audit entry.
              </p>
            </div>

            <div className="card-formal p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-800 text-sm font-bold text-white">
                3
              </div>
              <h3 className="mt-4 text-lg font-semibold text-navy-900">
                Companies verify certificates through the official database.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Recruiters verify certificate IDs and optionally upload candidate files to instantly detect even a
                single-byte modification.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="border-t border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">Key Portal Benefits</h2>
            <p className="mt-2 text-sm text-slate-600">
              Built for institutional accountability, student privacy, and rapid recruiter verification.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="card-formal p-6">
              <Lock className="h-6 w-6 text-navy-800" />
              <h3 className="mt-3 text-base font-semibold text-navy-900">Secure Certificate Storage</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Private server-side file storage with role-based access control and zero public file exposure.
              </p>
            </div>

            <div className="card-formal p-6">
              <Clock className="h-6 w-6 text-navy-800" />
              <h3 className="mt-3 text-base font-semibold text-navy-900">Faster Recruitment Verification</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Eliminate weeks of manual emails and phone calls to college registrars with instant official checks.
              </p>
            </div>

            <div className="card-formal p-6">
              <Fingerprint className="h-6 w-6 text-navy-800" />
              <h3 className="mt-3 text-base font-semibold text-navy-900">Detection of Modified Certificates</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Any alteration—even one byte in grades, dates, or names—changes the SHA-256 digest and flags INVALID.
              </p>
            </div>

            <div className="card-formal p-6">
              <FileCheck2 className="h-6 w-6 text-navy-800" />
              <h3 className="mt-3 text-base font-semibold text-navy-900">Centralized Academic Records</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Unified ledger across colleges and affiliated universities with complete certificate version histories.
              </p>
            </div>

            <div className="card-formal p-6">
              <History className="h-6 w-6 text-navy-800" />
              <h3 className="mt-3 text-base font-semibold text-navy-900">Transparent Verification History</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Immutable audit trails log every upload, replacement, revocation, and recruiter verification check.
              </p>
            </div>

            <div className="card-formal flex flex-col justify-between bg-navy-900 p-6 text-white">
              <div>
                <h3 className="text-base font-semibold">Onboard Your Institution</h3>
                <p className="mt-1.5 text-sm text-navy-100">
                  Colleges and universities can apply for verified SCVP institutional access.
                </p>
              </div>
              <Link
                to="/register/institution"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white underline underline-offset-4"
              >
                Submit Institution Request
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
