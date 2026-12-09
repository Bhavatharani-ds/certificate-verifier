import { useEffect, useState } from 'react';
import { ShieldAlert, Building2, FileClock, Users, AlertTriangle } from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';

export const SUPER_ADMIN_NAV = [
  { to: '/dashboard/super-admin', label: 'System Overview', icon: <ShieldAlert className="h-4 w-4" /> },
  { to: '/super-admin/management', label: 'Institutions & Admins', icon: <Building2 className="h-4 w-4" /> },
  { to: '/audit-logs', label: 'System Audit & Verification Logs', icon: <FileClock className="h-4 w-4" /> },
];

export default function SuperAdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [recentCerts, setRecentCerts] = useState([]);
  const [recentVerifs, setRecentVerifs] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/super-admin/overview'),
      api.get('/super-admin/certificates'),
      api.get('/super-admin/verification-logs'),
    ])
      .then(([ovRes, certRes, verRes]) => {
        setOverview(ovRes.data);
        setRecentCerts((certRes.data.certificates || []).slice(0, 10));
        setRecentVerifs((verRes.data.verificationLogs || []).slice(0, 10));
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load system overview.'));
  }, []);

  const m = overview?.metrics;

  return (
    <DashboardLayout
      title="Super Administrator Dashboard"
      subtitle="System-wide monitoring, security alerts, institutional oversight, and verification telemetry"
      navItems={SUPER_ADMIN_NAV}
    >
      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">{error}</div>
      )}

      {m && (
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Total Institutions</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalInstitutions}</p>
            <p className="text-[11px] text-amber-700">{m.pendingInstitutions} pending approval</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Total Students</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalStudents}</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Total Certificates</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalCertificates}</p>
            <p className="text-[11px] text-emerald-700">{m.verifiedCertificates} verified</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Verifications</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{m.totalVerifications}</p>
            <p className="text-[11px] text-rose-700">{m.invalidVerifications} invalid flags</p>
          </div>
          <div className="card-formal p-4">
            <p className="text-xs font-medium text-slate-500">Failed Login Alerts</p>
            <p className="mt-1 text-2xl font-bold text-rose-700">{m.failedLoginsCount}</p>
            <p className="text-[11px] text-slate-500">{m.suspendedInstitutions} suspended inst.</p>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Security & Failed Login Monitor */}
        <div className="card-formal overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
            <AlertTriangle className="h-5 w-5 text-rose-700" />
            <h2 className="text-base font-bold text-navy-900">Suspicious Activity &amp; Failed Logins</h2>
          </div>
          <div className="divide-y divide-slate-200">
            {(overview?.suspiciousActivities || []).map((log) => (
              <div key={log.logId} className="px-6 py-3 text-xs">
                <div className="flex items-center justify-between font-semibold text-navy-900">
                  <span>{log.action}</span>
                  <span className="font-mono text-slate-500">{log.IPAddress}</span>
                </div>
                <p className="mt-1 text-slate-600">{log.actionDescription}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{new Date(log.timestamp).toLocaleString()}</p>
              </div>
            ))}
            {(!overview?.suspiciousActivities || overview.suspiciousActivities.length === 0) && (
              <p className="p-6 text-sm text-slate-500">No suspicious events logged.</p>
            )}
          </div>
        </div>

        {/* Recent Verification Activity */}
        <div className="card-formal overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
            <Users className="h-5 w-5 text-navy-800" />
            <h2 className="text-base font-bold text-navy-900">Recent Verification Activity</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-left font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Company</th>
                  <th className="px-4 py-2.5">Cert ID</th>
                  <th className="px-4 py-2.5">Result</th>
                  <th className="px-4 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {recentVerifs.map((v) => (
                  <tr key={v.verificationId}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{v.companyName}</td>
                    <td className="px-4 py-2.5 font-mono text-navy-900">{v.certificateId}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={v.verificationResult} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{new Date(v.timestamp).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* All Certificates Snapshot */}
      <div className="card-formal mt-8 overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">Recent System-Wide Certificate Records</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Certificate ID</th>
                <th className="px-5 py-3">Reg. No</th>
                <th className="px-5 py-3">Institution</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Version</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {recentCerts.map((c) => (
                <tr key={c.certificateId}>
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-navy-900">{c.certificateId}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{c.registrationNumber}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{c.institutionId}</td>
                  <td className="px-5 py-3">{c.certificateType}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={c.certificateStatus} />
                  </td>
                  <td className="px-5 py-3 text-xs">v{c.versionNumber}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
