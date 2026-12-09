import { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  Eye,
  Download,
  FileJson,
  ShieldCheck,
  Lock,
  UserCheck,
  Check,
  X,
} from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import CertificatePreviewModal from '../components/CertificatePreviewModal';

export default function StudentDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewCert, setPreviewCert] = useState(null);
  const [consentMsg, setConsentMsg] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDownloadSummary = async (cert) => {
    try {
      const res = await api.get(`/student/certificates/${cert.certificateId}/summary`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cert.certificateId}-verified-details.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Unable to download verified certificate summary.');
    }
  };

  const handleDownloadFile = async (cert) => {
    try {
      const res = await api.get(`/student/certificates/${cert.certificateId}/file?download=true`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cert.certificateId}-${cert.originalFileName || 'certificate'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Unable to download certificate file.');
    }
  };

  const handleConsentResponse = async (consentId, status) => {
    setConsentMsg('');
    try {
      await api.patch(`/student/consent/${consentId}`, { status });
      setConsentMsg(`Consent request updated to ${status}.`);
      loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update consent status.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Student Dashboard" subtitle="Loading your academic credentials...">
        <div className="card-formal p-8 text-center text-sm text-slate-600">Loading academic profile...</div>
      </DashboardLayout>
    );
  }

  const profile = data?.profile;
  const certificates = data?.certificates || [];
  const consentRequests = data?.consentRequests || [];

  return (
    <DashboardLayout
      title="Student Credential Dashboard"
      subtitle="Read-only verified academic profile, certificates, and SHA-256 fingerprints"
    >
      {error && (
        <div className="mb-6 rounded-md border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      <div className="mb-6 flex items-center gap-2.5 rounded-md border border-navy-200 bg-navy-50 px-4 py-3 text-xs text-navy-900">
        <Lock className="h-4 w-4 shrink-0" />
        <span>
          <strong>Read-Only Credential Vault:</strong> Official certificates are issued and cryptographically signed
          exclusively by your college or university. Students cannot upload, edit, replace, or delete official files.
        </span>
      </div>

      {/* Personal Academic Profile */}
      {profile && (
        <div className="card-formal mb-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-navy-900">Personal &amp; Academic Profile</h2>
            {profile.isDemoStudent && (
              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                DEMO STUDENT RECORD
              </span>
            )}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Full Name</p>
              <p className="mt-0.5 text-sm font-semibold text-navy-900">{profile.fullName}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Registration Number</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-navy-900">{profile.registrationNumber}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">College</p>
              <p className="mt-0.5 text-sm font-medium text-slate-800">{profile.collegeName}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Affiliated University</p>
              <p className="mt-0.5 text-sm font-medium text-slate-800">{profile.universityName}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Department</p>
              <p className="mt-0.5 text-sm text-slate-800">{profile.department}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Course / Program</p>
              <p className="mt-0.5 text-sm text-slate-800">{profile.course}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Academic Admission Year</p>
              <p className="mt-0.5 text-sm text-slate-800">{profile.admissionYear}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Graduation Year</p>
              <p className="mt-0.5 text-sm text-slate-800">{profile.graduationYear}</p>
            </div>
          </div>
        </div>
      )}

      {/* Certificates List */}
      <div className="card-formal mb-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-navy-800" />
            <h2 className="text-base font-bold text-navy-900">Official Academic Certificates ({certificates.length})</h2>
          </div>
        </div>

        {certificates.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No official certificates have been uploaded for your registration number yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {certificates.map((cert) => (
              <div key={cert.certificateId} className="p-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-navy-900">{cert.certificateId}</span>
                      <StatusBadge status={cert.certificateStatus} />
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        v{cert.versionNumber}
                      </span>
                      {cert.isDemoRecord ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          DEMO RECORD
                        </span>
                      ) : (
                        <span className="rounded bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-800">
                          OFFICIAL RECORD
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{cert.certificateType}</h3>
                    <p className="text-xs text-slate-500">
                      Issued: {new Date(cert.issueDate).toLocaleDateString()} • Uploaded:{' '}
                      {new Date(cert.uploadDate).toLocaleDateString()}
                    </p>
                    {cert.revocationReason && (
                      <p className="text-xs font-medium text-rose-700">
                        Revocation Notice: {cert.revocationReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadFile(cert)}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download File
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSummary(cert)}
                      className="btn-primary py-1.5 text-xs"
                    >
                      <FileJson className="h-3.5 w-3.5" />
                      Verified Details
                    </button>
                  </div>
                </div>

                {/* Read-only SHA-256 fingerprint */}
                <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <ShieldCheck className="h-4 w-4 text-navy-800" />
                    SHA-256 Cryptographic Fingerprint (Read-Only)
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={cert.originalFileHash}
                    aria-label={`SHA-256 hash for ${cert.certificateId}`}
                    className="mt-1.5 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-navy-900 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Company Consent Requests */}
      <div className="card-formal overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-navy-800" />
            <h2 className="text-base font-bold text-navy-900">Employer Record Access Consent</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Companies require your explicit approval to access personal details (email, phone, date of birth).
          </p>
        </div>

        {consentMsg && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-6 py-3 text-xs font-medium text-emerald-800">
            {consentMsg}
          </div>
        )}

        {consentRequests.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No employer consent requests at this time.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Company</th>
                  <th className="px-6 py-3">Purpose</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {consentRequests.map((c) => (
                  <tr key={c.consentId}>
                    <td className="px-6 py-3 font-medium text-navy-900">{c.companyName}</td>
                    <td className="px-6 py-3 text-slate-600">{c.purpose}</td>
                    <td className="px-6 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex gap-2">
                        {c.status !== 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => handleConsentResponse(c.consentId, 'APPROVED')}
                            className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        )}
                        {c.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleConsentResponse(c.consentId, 'REJECTED')}
                            className="inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        )}
                        {c.status === 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => handleConsentResponse(c.consentId, 'REVOKED')}
                            className="inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Revoke Consent
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewCert && (
        <CertificatePreviewModal
          certificate={previewCert}
          fileEndpoint={`/student/certificates/${previewCert.certificateId}/file`}
          onClose={() => setPreviewCert(null)}
        />
      )}
    </DashboardLayout>
  );
}
