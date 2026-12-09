import { useEffect, useState, useCallback } from 'react';
import { Landmark, CheckCircle2, Ban, FileClock, Building2 } from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';

export const UNIVERSITY_NAV = [
  { to: '/dashboard/university', label: 'University Overview', icon: <Landmark className="h-4 w-4" /> },
  { to: '/audit-logs', label: 'Corrections & Audit Logs', icon: <FileClock className="h-4 w-4" /> },
];

export default function UniversityDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [records, setRecords] = useState({ certificates: [], students: [] });
  const [auditInfo, setAuditInfo] = useState({ corrections: [], revocations: [] });
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [dashRes, recRes, audRes] = await Promise.all([
        api.get('/university/dashboard'),
        api.get('/university/records', { params: statusFilter ? { status: statusFilter } : {} }),
        api.get('/university/audit-reports'),
      ]);
      setDashboard(dashRes.data);
      setRecords(recRes.data);
      setAuditInfo(audRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load university dashboard.');
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVerifySubmission = async (certificateId, decision) => {
    setFeedback('');
    setError('');
    try {
      const res = await api.patch(`/university/certificates/${certificateId}/verify`, {
        decision,
        reason: decision === 'REVOKED' ? 'Rejected during university verification' : undefined,
      });
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update submission.');
    }
  };

  const handleToggleCollege = async (institutionId, approvalStatus) => {
    setFeedback('');
    setError('');
    try {
      const res = await api.patch(`/university/colleges/${institutionId}/status`, { approvalStatus });
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update college status.');
    }
  };

  const m = dashboard?.metrics;

  return (
    <DashboardLayout
      title="University Administrator Dashboard"
      subtitle="Monitor affiliated colleges, verify pending submissions, and review institution-wise reports"
      navItems={UNIVERSITY_NAV}
    >
      {feedback && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">{error}</div>
      )}

      {m && (
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-6">
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Affiliated Colleges</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.affiliatedCollegesCount}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Total Students</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalStudents}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Certificates Issued</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalCertificates}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Pending Review</p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{m.pendingApprovals}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Corrections (v2+)</p>
            <p className="mt-1 text-2xl font-bold text-navy-800">{m.correctionsCount}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Revoked</p>
            <p className="mt-1 text-2xl font-bold text-rose-700">{m.revokedCertificates}</p>
          </div>
        </div>
      )}

      {/* Institution-wise Report */}
      <div className="card-formal mb-8 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
          <Building2 className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-bold text-navy-900">Affiliated Colleges &amp; Institution-Wise Reports</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Institution ID</th>
                <th className="px-5 py-3">College Name</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3">Certificates</th>
                <th className="px-5 py-3">Pending</th>
                <th className="px-5 py-3">Revoked</th>
                <th className="px-5 py-3 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {(dashboard?.institutionStats || []).map((st) => (
                <tr key={st.institutionId}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{st.institutionId}</td>
                  <td className="px-5 py-3 font-medium text-navy-900">{st.institutionName}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={st.approvalStatus} />
                  </td>
                  <td className="px-5 py-3">{st.students}</td>
                  <td className="px-5 py-3">{st.certificates}</td>
                  <td className="px-5 py-3 font-semibold text-amber-700">{st.pending}</td>
                  <td className="px-5 py-3 font-semibold text-rose-700">{st.revoked}</td>
                  <td className="px-5 py-3 text-right">
                    {st.approvalStatus === 'APPROVED' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleCollege(st.institutionId, 'SUSPENDED')}
                        className="rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleCollege(st.institutionId, 'APPROVED')}
                        className="rounded border border-emerald-300 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Institutional Certificate Submissions */}
      <div className="card-formal mb-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">Institutional Certificate Submissions</h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-formal w-48"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending Approval</option>
            <option value="VERIFIED">Verified</option>
            <option value="REVOKED">Revoked</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Certificate ID</th>
                <th className="px-5 py-3">College ID</th>
                <th className="px-5 py-3">Student Reg.</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Ver.</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {records.certificates.map((cert) => (
                <tr key={cert.certificateId}>
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-navy-900">{cert.certificateId}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{cert.institutionId}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{cert.registrationNumber}</td>
                  <td className="px-5 py-3 text-slate-800">{cert.certificateType}</td>
                  <td className="px-5 py-3 text-xs">v{cert.versionNumber}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={cert.certificateStatus} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {cert.certificateStatus === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => handleVerifySubmission(cert.certificateId, 'VERIFIED')}
                          className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verify
                        </button>
                      )}
                      {cert.certificateStatus !== 'REVOKED' && (
                        <button
                          type="button"
                          onClick={() => handleVerifySubmission(cert.certificateId, 'REVOKED')}
                          className="inline-flex items-center gap-1 rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Revoke
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Corrections & Revocations Tracker */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-formal p-5">
          <h3 className="text-sm font-bold text-navy-900">Certificate Corrections (v2+)</h3>
          {auditInfo.corrections.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No certificate replacements recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200 text-xs">
              {auditInfo.corrections.map((c) => (
                <li key={c.certificateId} className="py-2.5">
                  <span className="font-mono font-semibold text-navy-900">{c.certificateId}</span> •{' '}
                  <span>{c.certificateType}</span> (now v{c.versionNumber})
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card-formal p-5">
          <h3 className="text-sm font-bold text-rose-800">Revoked Certificates</h3>
          {auditInfo.revocations.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No revoked certificates across affiliated colleges.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200 text-xs">
              {auditInfo.revocations.map((c) => (
                <li key={c.certificateId} className="py-2.5">
                  <span className="font-mono font-semibold text-navy-900">{c.certificateId}</span> ({c.registrationNumber}
                  ) — <span className="text-rose-700">{c.revocationReason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
