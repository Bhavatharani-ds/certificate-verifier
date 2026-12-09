import { useState } from 'react';
import { useLocation, useParams, Link } from 'react-router-dom';
import { CheckCircle2, FileWarning, Ban, Clock, ShieldCheck, ArrowLeft } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const RESULT_STYLES = {
  VERIFIED: {
    box: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    icon: <CheckCircle2 className="h-8 w-8 text-emerald-700" />,
    title: 'VERIFIED — Authentic Institutional Certificate',
  },
  INVALID: {
    box: 'border-rose-300 bg-rose-50 text-rose-900',
    icon: <FileWarning className="h-8 w-8 text-rose-700" />,
    title: 'INVALID — Verification Failed or Hash Mismatch',
  },
  REVOKED: {
    box: 'border-rose-300 bg-rose-50 text-rose-900',
    icon: <Ban className="h-8 w-8 text-rose-700" />,
    title: 'REVOKED — Officially Withdrawn by Institution',
  },
  PENDING: {
    box: 'border-amber-300 bg-amber-50 text-amber-900',
    icon: <Clock className="h-8 w-8 text-amber-700" />,
    title: 'PENDING — Awaiting Institutional Approval',
  },
};

export default function VerificationResultPage() {
  const { certificateId: paramCertId } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const [result, setResult] = useState(location.state?.verificationResponse || null);
  const [certIdInput, setCertIdInput] = useState(paramCertId || '');
  const [regNoInput, setRegNoInput] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('certificateId', certIdInput.trim());
      if (regNoInput.trim()) fd.append('registrationNumber', regNoInput.trim());
      if (file) fd.append('certificateFile', file);
      const res = await api.post('/company/verify', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Verification requires an authenticated Company account.');
    } finally {
      setLoading(false);
    }
  };

  const banner = result ? RESULT_STYLES[result.verificationResult] || RESULT_STYLES.INVALID : null;

  return (
    <div className="min-h-[calc(100vh-140px)] bg-slate-50 py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Certificate Verification Results</h1>
            <p className="text-xs text-slate-600">
              Cryptographic SHA-256 and institutional registry authenticity report
            </p>
          </div>
          {user?.role === 'COMPANY' && (
            <Link to="/dashboard/company" className="btn-secondary text-xs">
              <ArrowLeft className="h-4 w-4" />
              Back to Company Dashboard
            </Link>
          )}
        </div>

        {!user || user.role !== 'COMPANY' ? (
          <div className="card-formal mb-6 p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-6 w-6 text-navy-800" />
              <div>
                <h2 className="text-base font-semibold text-navy-900">Company Recruiter Authentication Required</h2>
                <p className="mt-1 text-sm text-slate-600">
                  To protect student privacy and maintain a verified audit log of every check, please sign in with a
                  Company / Recruiter account to run official verifications.
                </p>
                <Link to="/login/company" className="btn-primary mt-4 text-xs">
                  Go to Company Verification Login
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="card-formal mb-6 p-6">
            <h2 className="text-sm font-bold text-navy-900">Verify Another Certificate</h2>
            {error && (
              <div className="mt-3 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>
            )}
            <form onSubmit={handleVerify} className="mt-3 grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={certIdInput}
                onChange={(e) => setCertIdInput(e.target.value)}
                placeholder="Certificate ID"
                className="input-formal font-mono uppercase"
              />
              <input
                type="text"
                value={regNoInput}
                onChange={(e) => setRegNoInput(e.target.value)}
                placeholder="Reg. No (optional)"
                className="input-formal font-mono uppercase"
              />
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="input-formal text-xs"
              />
              <div className="sm:col-span-3">
                <button type="submit" disabled={loading} className="btn-primary text-xs">
                  {loading ? 'Checking...' : 'Verify Certificate'}
                </button>
              </div>
            </form>
          </div>
        )}

        {result && banner && (
          <div className="card-formal overflow-hidden">
            <div className={`border-b p-6 ${banner.box}`}>
              <div className="flex items-start gap-4">
                {banner.icon}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{banner.title}</h2>
                    {result.details?.isDemoRecord && (
                      <span className="rounded bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">
                        DEMO RECORD
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm">{result.reason}</p>
                  <p className="mt-2 font-mono text-xs opacity-80">
                    Verification ID: {result.verificationId} • Checked At: {new Date(result.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {result.details && (
              <div className="p-6">
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Official Credential Metadata
                </h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">Certificate ID</p>
                    <p className="font-mono text-sm font-bold text-navy-900">{result.details.certificateId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Registry Status</p>
                    <div className="mt-0.5">
                      <StatusBadge status={result.details.officialStatus} />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Student Name &amp; Reg. No</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {result.details.studentName} ({result.details.registrationNumber})
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Certificate Type</p>
                    <p className="text-sm font-medium text-slate-900">{result.details.certificateType}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Issuing Institution</p>
                    <p className="text-sm text-slate-800">{result.details.institutionName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Affiliated University</p>
                    <p className="text-sm text-slate-800">{result.details.universityName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Department &amp; Course</p>
                    <p className="text-sm text-slate-800">
                      {result.details.department} — {result.details.course}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Year of Completion / Issue Date</p>
                    <p className="text-sm text-slate-800">
                      {result.details.graduationYear} • Issued {new Date(result.details.issueDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-600">Official Database SHA-256 Hash</p>
                    <p className="mt-1 break-all font-mono text-xs text-navy-900">{result.details.officialHash}</p>
                  </div>
                  {result.details.hashChecked && (
                    <div>
                      <p className="text-xs font-semibold text-slate-600">
                        Submitted File SHA-256 Hash (
                        {result.details.hashMatched ? 'EXACT MATCH' : 'MISMATCH DETECTED'})
                      </p>
                      <p
                        className={`mt-1 break-all font-mono text-xs ${
                          result.details.hashMatched ? 'text-emerald-800' : 'text-rose-700 font-bold'
                        }`}
                      >
                        {result.details.submittedFileHash}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
