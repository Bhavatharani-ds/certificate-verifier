import { useState, useEffect } from 'react';
import { Upload, CheckCircle2, Fingerprint } from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import { COLLEGE_NAV } from './CollegeDashboardPage';

const CERTIFICATE_TYPES = [
  'Degree Certificate',
  'Provisional Certificate',
  'Semester Marksheet',
  'Consolidated Marksheet',
  'Transfer Certificate',
  'Bonafide Certificate',
  'Migration Certificate',
];

export default function CertificateUploadPage() {
  const [students, setStudents] = useState([]);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [certificateType, setCertificateType] = useState(CERTIFICATE_TYPES[0]);
  const [issueDate, setIssueDate] = useState('');
  const [submissionMode, setSubmissionMode] = useState('VERIFIED');
  const [file, setFile] = useState(null);
  const [uploadedCert, setUploadedCert] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/college/students')
      .then((res) => setStudents(res.data.students || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF, JPG, or PNG certificate file.');
      return;
    }

    setSubmitting(true);
    setError('');
    setUploadedCert(null);
    try {
      const fd = new FormData();
      fd.append('registrationNumber', registrationNumber);
      fd.append('certificateType', certificateType);
      fd.append('issueDate', issueDate);
      fd.append('submissionMode', submissionMode);
      fd.append('certificateFile', file);

      const res = await api.post('/college/certificates', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadedCert(res.data.certificate);
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Certificate upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Upload Official Certificate"
      subtitle="Upload PDF/JPG/PNG credentials to compute SHA-256 hash and issue an official Certificate ID"
      navItems={COLLEGE_NAV}
    >
      <div className="card-formal max-w-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
          <Upload className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-bold text-navy-900">Certificate Issuance Form</h2>
        </div>

        {uploadedCert && (
          <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5" />
                Certificate Anchored Successfully
              </div>
              <StatusBadge status={uploadedCert.certificateStatus} />
            </div>
            <div className="mt-3 space-y-1 text-xs">
              <p>
                <strong>Certificate ID:</strong>{' '}
                <span className="font-mono font-semibold">{uploadedCert.certificateId}</span>
              </p>
              <p>
                <strong>Student Reg. No:</strong>{' '}
                <span className="font-mono">{uploadedCert.registrationNumber}</span>
              </p>
              <div className="mt-2 rounded border border-emerald-200 bg-white p-2.5">
                <span className="flex items-center gap-1 font-semibold text-navy-900">
                  <Fingerprint className="h-4 w-4" />
                  Generated SHA-256 Digest (from exact file bytes):
                </span>
                <p className="mt-1 break-all font-mono text-xs text-slate-800">{uploadedCert.originalFileHash}</p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-formal">Student Registration Number</label>
              <input
                type="text"
                required
                list="college-students-list"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                className="input-formal font-mono uppercase"
                placeholder="e.g., STU2026001"
              />
              <datalist id="college-students-list">
                {students.map((s) => (
                  <option key={s.studentId} value={s.registrationNumber}>
                    {s.fullName} ({s.department})
                  </option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="label-formal">Certificate Type</label>
              <select
                value={certificateType}
                onChange={(e) => setCertificateType(e.target.value)}
                className="input-formal"
              >
                {CERTIFICATE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-formal">Official Issue Date</label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Issuance Workflow</label>
              <select
                value={submissionMode}
                onChange={(e) => setSubmissionMode(e.target.value)}
                className="input-formal"
              >
                <option value="VERIFIED">Direct Institutional Issue (VERIFIED)</option>
                <option value="PENDING">Submit for University Verification (PENDING)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label-formal">Certificate Document (PDF, JPG, or PNG • Max 5 MB)</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="input-formal"
            />
            <p className="mt-1 text-xs text-slate-500">
              File magic bytes are verified on the server, stored in private non-public storage, and hashed via SHA-256.
            </p>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary">
            <Upload className="h-4 w-4" />
            {submitting ? 'Hashing & Uploading...' : 'Upload & Generate SHA-256 Fingerprint'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
