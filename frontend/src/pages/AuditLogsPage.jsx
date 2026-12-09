import { useEffect, useState } from 'react';
import { FileClock, Search } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../components/DashboardLayout';
import { SUPER_ADMIN_NAV } from './SuperAdminDashboardPage';
import { COLLEGE_NAV } from './CollegeDashboardPage';
import { UNIVERSITY_NAV } from './UniversityDashboardPage';

export default function AuditLogsPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const navItems =
    user?.role === 'SUPER_ADMIN'
      ? SUPER_ADMIN_NAV
      : user?.role === 'UNIVERSITY_ADMIN'
      ? UNIVERSITY_NAV
      : COLLEGE_NAV;

  useEffect(() => {
    let endpoint = '/super-admin/audit-logs';
    if (user?.role === 'COLLEGE_ADMIN') endpoint = '/college/audit-history';
    if (user?.role === 'UNIVERSITY_ADMIN') endpoint = '/university/audit-reports';

    api
      .get(endpoint, { params: search ? { search } : {} })
      .then((res) => setLogs(res.data.auditLogs || []))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load audit logs.'));
  }, [user?.role, search]);

  const filtered = logs.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.action?.toLowerCase().includes(q) ||
      l.userId?.toLowerCase().includes(q) ||
      l.certificateId?.toLowerCase().includes(q) ||
      l.actionDescription?.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      title="Immutable Audit Logs"
      subtitle="Append-only security trail for certificate issuance, replacements, revocations, logins, and verifications"
      navItems={navItems}
    >
      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">{error}</div>
      )}

      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Action, User ID, Certificate ID, or description..."
            className="input-formal pl-9"
          />
        </div>
      </div>

      <div className="card-formal overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
          <FileClock className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-bold text-navy-900">Audit Entries ({filtered.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Log ID</th>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Certificate ID</th>
                <th className="px-5 py-3">IP Address</th>
                <th className="px-5 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filtered.map((l) => (
                <tr key={l.logId}>
                  <td className="px-5 py-3 font-mono text-slate-600">{l.logId}</td>
                  <td className="px-5 py-3 whitespace-nowrap text-slate-500">
                    {new Date(l.timestamp).toLocaleString()}
                  </td>
                  <td className="px-5 py-3">
                    <span className="font-mono font-semibold text-navy-900">{l.userId}</span>
                    <span className="ml-1 text-[11px] text-slate-500">({l.actorRole})</span>
                  </td>
                  <td className="px-5 py-3 font-semibold text-navy-800">{l.action}</td>
                  <td className="px-5 py-3 font-mono text-slate-700">{l.certificateId || '—'}</td>
                  <td className="px-5 py-3 font-mono text-slate-500">{l.IPAddress}</td>
                  <td className="px-5 py-3 text-slate-700">{l.actionDescription}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-center text-slate-500">
                    No matching audit records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
