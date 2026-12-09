import { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  UserPlus,
  Upload,
  FileClock,
  Eye,
  RefreshCw,
  Ban,
  Search,
} from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import CertificatePreviewModal from '../components/CertificatePreviewModal';

export const COLLEGE_NAV = [
  { to: '/dashboard/college', label: 'College Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/college/register-student', label: 'Register Student', icon: <UserPlus className="h-4 w-4" /> },
  { to: '/college/upload-certificate', label: 'Upload Certificate', icon: <Upload className="h-4 w-4" /> },
  { to: '/audit-logs', label: 'Upload & Audit History', icon: <FileClock className="h-4 w-4" /> },
];

export default function CollegeDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [students, setStudents] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [search, setSearch] = useState('');
  const [previewCert, setPreviewCert] = useState(null);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [replaceFile, setReplaceFile] = useState(null);
  const [replaceReason, setReplaceReason] = useState('');
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [editStudent, setEditStudent] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [ovRes, stuRes, certRes] = await Promise.all([
        api.get('/college/dashboard'),
        api.get('/college/students', { params: search ? { search } : {} }),
        api.get('/college/certificates', { params: search ? { search } : {} }),
      ]);
      setOverview(ovRes.data);
      setStudents(stuRes.data.students);
      setCertificates(certRes.data.certificates);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load college dashboard.');
    }
  }, [search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReplaceSubmit = async (e) => {
    e.preventDefault();
    if (!replaceTarget || !replaceFile) return;
    setError('');
    setFeedback('');
    try {
      const fd = new FormData();
      fd.append('certificateFile', replaceFile);
      fd.append('changeReason', replaceReason || 'Institutional certificate correction');
      const res = await api.put(`/college/certificates/${replaceTarget.certificateId}/replace`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeedback(res.data.message);
      setReplaceTarget(null);
      setReplaceFile(null);
      setReplaceReason('');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to replace certificate.');
    }
  };

  const handleRevokeSubmit = async (e) => {
    e.preventDefault();
    if (!revokeTarget) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.patch(`/college/certificates/${revokeTarget.certificateId}/revoke`, {
        reason: revokeReason,
      });
      setFeedback(res.data.message);
      setRevokeTarget(null);
      setRevokeReason('');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to revoke certificate.');
    }
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    if (!editStudent) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.patch(`/college/students/${editStudent.studentId}`, {
        fullName: editStudent.fullName,
        department: editStudent.department,
        course: editStudent.course,
        graduationYear: Number(editStudent.graduationYear),
        mobileNumber: editStudent.mobileNumber,
      });
      setFeedback(res.data.message);
      setEditStudent(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update student.');
    }
  };

  const m = overview?.metrics;

  return (
    <DashboardLayout
      title="College Administrator Dashboard"
      subtitle="Manage institution-scoped students, issue SHA-256 certificates, and track version history"
      navItems={COLLEGE_NAV}
    >
      {feedback && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">{error}</div>
      )}

      {/* Metrics */}
      {m && (
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Enrolled Students</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalStudents}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Total Certificates</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalCertificates}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Verified</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{m.verifiedCount}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Pending Approval</p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{m.pendingCount}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Revoked</p>
            <p className="mt-1 text-2xl font-bold text-rose-700">{m.revokedCount}</p>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="mb-6 flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Registration No, Certificate ID, or Student Name..."
            className="input-formal pl-9"
          />
        </div>
      </div>

      {/* Certificates Table */}
      <div className="card-formal mb-8 overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">Issued Certificates ({certificates.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Certificate ID</th>
                <th className="px-5 py-3">Reg. No</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">SHA-256 Digest</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Ver.</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {certificates.map((cert) => (
                <tr key={cert.certificateId}>
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-navy-900">{cert.certificateId}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{cert.registrationNumber}</td>
                  <td className="px-5 py-3 text-slate-800">{cert.certificateType}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">
                    {cert.originalFileHash.slice(0, 14)}...
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={cert.certificateStatus} />
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">v{cert.versionNumber}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewCert(cert)}
                        className="rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        title="Preview & Download"
                      >
                        <Eye className="inline h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplaceTarget(cert)}
                        className="rounded border border-slate-300 px-2 py-1 text-xs font-medium text-navy-800 hover:bg-slate-100"
                        title="Replace with New Version"
                      >
                        <RefreshCw className="inline h-3.5 w-3.5" /> Replace
                      </button>
                      {cert.certificateStatus !== 'REVOKED' && (
                        <button
                          type="button"
                          onClick={() => setRevokeTarget(cert)}
                          className="rounded border border-rose-300 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                          title="Revoke Certificate"
                        >
                          <Ban className="inline h-3.5 w-3.5" /> Revoke
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {certificates.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-center text-slate-500">
                    No certificates found for your institution.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Students Table */}
      <div className="card-formal overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">College Student Directory ({students.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Reg. No</th>
                <th className="px-5 py-3">Student Name</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {students.map((stu) => (
                <tr key={stu.studentId}>
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-navy-900">
                    {stu.registrationNumber}
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-900">{stu.fullName}</td>
                  <td className="px-5 py-3 text-slate-600">{stu.department}</td>
                  <td className="px-5 py-3 text-slate-600">{stu.course}</td>
                  <td className="px-5 py-3 text-xs text-slate-600">
                    {stu.admissionYear} – {stu.graduationYear}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setEditStudent({ ...stu })}
                      className="text-xs font-semibold text-navy-800 hover:underline"
                    >
                      Update Academic Info
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Modal */}
      {previewCert && (
        <CertificatePreviewModal
          certificate={previewCert}
          fileEndpoint={`/college/certificates/${previewCert.certificateId}/file`}
          onClose={() => setPreviewCert(null)}
        />
      )}

      {/* Replace Modal */}
      {replaceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="card-formal w-full max-w-md p-6">
            <h3 className="text-base font-bold text-navy-900">
              Replace Certificate {replaceTarget.certificateId}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              The current file and hash (v{replaceTarget.versionNumber}) will be preserved in version history.
            </p>
            <form onSubmit={handleReplaceSubmit} className="mt-4 space-y-4">
              <div>
                <label className="label-formal">New Certificate File (PDF, JPG, PNG)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  required
                  onChange={(e) => setReplaceFile(e.target.files?.[0] || null)}
                  className="input-formal"
                />
              </div>
              <div>
                <label className="label-formal">Reason for Replacement</label>
                <input
                  type="text"
                  required
                  value={replaceReason}
                  onChange={(e) => setReplaceReason(e.target.value)}
                  className="input-formal"
                  placeholder="e.g., Grade correction approved by Academic Council"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReplaceTarget(null)} className="btn-secondary text-xs">
                  Cancel
                </button>
                <button type="submit" className="btn-primary text-xs">
                  Upload New Version
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revoke Modal */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="card-formal w-full max-w-md p-6">
            <h3 className="text-base font-bold text-rose-800">Revoke {revokeTarget.certificateId}</h3>
            <p className="mt-1 text-xs text-slate-600">
              Recruiters verifying this certificate will immediately receive a REVOKED status.
            </p>
            <form onSubmit={handleRevokeSubmit} className="mt-4 space-y-4">
              <div>
                <label className="label-formal">Official Revocation Reason</label>
                <textarea
                  rows={3}
                  required
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  className="input-formal"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRevokeTarget(null)} className="btn-secondary text-xs">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Confirm Revocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="card-formal w-full max-w-md p-6">
            <h3 className="text-base font-bold text-navy-900">
              Update Student ({editStudent.registrationNumber})
            </h3>
            <form onSubmit={handleUpdateStudent} className="mt-4 space-y-3">
              <div>
                <label className="label-formal">Full Name</label>
                <input
                  type="text"
                  required
                  value={editStudent.fullName}
                  onChange={(e) => setEditStudent({ ...editStudent, fullName: e.target.value })}
                  className="input-formal"
                />
              </div>
              <div>
                <label className="label-formal">Department</label>
                <input
                  type="text"
                  required
                  value={editStudent.department}
                  onChange={(e) => setEditStudent({ ...editStudent, department: e.target.value })}
                  className="input-formal"
                />
              </div>
              <div>
                <label className="label-formal">Course</label>
                <input
                  type="text"
                  required
                  value={editStudent.course}
                  onChange={(e) => setEditStudent({ ...editStudent, course: e.target.value })}
                  className="input-formal"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-formal">Graduation Year</label>
                  <input
                    type="number"
                    required
                    value={editStudent.graduationYear}
                    onChange={(e) => setEditStudent({ ...editStudent, graduationYear: e.target.value })}
                    className="input-formal"
                  />
                </div>
                <div>
                  <label className="label-formal">Mobile Number</label>
                  <input
                    type="text"
                    required
                    value={editStudent.mobileNumber}
                    onChange={(e) => setEditStudent({ ...editStudent, mobileNumber: e.target.value })}
                    className="input-formal"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditStudent(null)} className="btn-secondary text-xs">
                  Cancel
                </button>
                <button type="submit" className="btn-primary text-xs">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
