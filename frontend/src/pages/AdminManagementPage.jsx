import { useEffect, useState, useCallback } from 'react';
import { Building2, UserPlus } from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import { SUPER_ADMIN_NAV } from './SuperAdminDashboardPage';

export default function AdminManagementPage() {
  const [institutions, setInstitutions] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [newInst, setNewInst] = useState({
    institutionName: '',
    institutionType: 'COLLEGE',
    universityId: '',
    officialEmail: '',
    accreditationDetails: '',
    address: '',
  });

  const [newAdmin, setNewAdmin] = useState({
    fullName: '',
    email: '',
    role: 'COLLEGE_ADMIN',
    institutionId: '',
    password: '',
  });

  const loadData = useCallback(async () => {
    try {
      const [instRes, admRes] = await Promise.all([
        api.get('/super-admin/institutions'),
        api.get('/super-admin/admins'),
      ]);
      setInstitutions(instRes.data.institutions || []);
      setAdmins(admRes.data.admins || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load institutional records.');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleInstitutionStatus = async (institutionId, approvalStatus) => {
    setError('');
    setFeedback('');
    try {
      const res = await api.patch(`/super-admin/institutions/${institutionId}`, { approvalStatus });
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    }
  };

  const handleTogglePermission = async (inst, permKey) => {
    setError('');
    setFeedback('');
    try {
      const updatedPerms = {
        ...inst.permissions,
        [permKey]: !inst.permissions?.[permKey],
      };
      const res = await api.patch(`/super-admin/institutions/${inst.institutionId}`, {
        permissions: updatedPerms,
      });
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Permission update failed.');
    }
  };

  const handleCreateInstitution = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await api.post('/super-admin/institutions', newInst);
      setFeedback('Institution created and approved.');
      setNewInst({
        institutionName: '',
        institutionType: 'COLLEGE',
        universityId: '',
        officialEmail: '',
        accreditationDetails: '',
        address: '',
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create institution.');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await api.post('/super-admin/admins', newAdmin);
      setFeedback('Administrator account created successfully.');
      setNewAdmin({ fullName: '', email: '', role: 'COLLEGE_ADMIN', institutionId: '', password: '' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create admin account.');
    }
  };

  const handleAdminStatus = async (userId, accountStatus) => {
    setError('');
    setFeedback('');
    try {
      const res = await api.patch(`/super-admin/admins/${userId}/status`, { accountStatus });
      setFeedback(res.data.message);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update admin status.');
    }
  };

  const universities = institutions.filter((i) => i.institutionType === 'UNIVERSITY');

  return (
    <DashboardLayout
      title="Institution & Administrator Management"
      subtitle="Approve, suspend, and configure institution-level permissions and administrator accounts"
      navItems={SUPER_ADMIN_NAV}
    >
      {feedback && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">{error}</div>
      )}

      {/* Institutions Table */}
      <div className="card-formal mb-8 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
          <Building2 className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-bold text-navy-900">Registered Colleges &amp; Universities</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Name &amp; Type</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Institution Permissions</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {institutions.map((inst) => (
                <tr key={inst.institutionId}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{inst.institutionId}</td>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-navy-900">{inst.institutionName}</p>
                    <p className="text-xs text-slate-500">
                      {inst.institutionType} • {inst.officialEmail}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={inst.approvalStatus} />
                  </td>
                  <td className="px-5 py-3 text-xs">
                    {inst.institutionType === 'COLLEGE' ? (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePermission(inst, 'canIssueCertificates')}
                          className={`rounded border px-2 py-0.5 ${
                            inst.permissions?.canIssueCertificates
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-slate-300 bg-slate-100 text-slate-600'
                          }`}
                        >
                          Issue: {inst.permissions?.canIssueCertificates ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePermission(inst, 'requiresUniversityApproval')}
                          className={`rounded border px-2 py-0.5 ${
                            inst.permissions?.requiresUniversityApproval
                              ? 'border-amber-300 bg-amber-50 text-amber-800'
                              : 'border-slate-300 bg-slate-100 text-slate-600'
                          }`}
                        >
                          Uni Approval: {inst.permissions?.requiresUniversityApproval ? 'REQ' : 'OPT'}
                        </button>
                      </div>
                    ) : (
                      <span className="text-slate-400">University Oversight</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      {inst.approvalStatus !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => handleInstitutionStatus(inst.institutionId, 'APPROVED')}
                          className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          Approve
                        </button>
                      )}
                      {inst.approvalStatus === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => handleInstitutionStatus(inst.institutionId, 'REJECTED')}
                          className="rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Reject
                        </button>
                      )}
                      {inst.approvalStatus === 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => handleInstitutionStatus(inst.institutionId, 'SUSPENDED')}
                          className="rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Suspend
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

      {/* Create Institution & Create Admin Forms */}
      <div className="mb-8 grid gap-8 lg:grid-cols-2">
        <div className="card-formal p-6">
          <h3 className="text-base font-bold text-navy-900">Register New Institution</h3>
          <form onSubmit={handleCreateInstitution} className="mt-4 space-y-3">
            <div>
              <label className="label-formal">Institution Name</label>
              <input
                type="text"
                required
                value={newInst.institutionName}
                onChange={(e) => setNewInst({ ...newInst, institutionName: e.target.value })}
                className="input-formal"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-formal">Type</label>
                <select
                  value={newInst.institutionType}
                  onChange={(e) => setNewInst({ ...newInst, institutionType: e.target.value })}
                  className="input-formal"
                >
                  <option value="COLLEGE">College</option>
                  <option value="UNIVERSITY">University</option>
                </select>
              </div>
              {newInst.institutionType === 'COLLEGE' && (
                <div>
                  <label className="label-formal">Affiliated University</label>
                  <select
                    value={newInst.universityId}
                    onChange={(e) => setNewInst({ ...newInst, universityId: e.target.value })}
                    className="input-formal"
                  >
                    <option value="">Select University</option>
                    {universities.map((u) => (
                      <option key={u.institutionId} value={u.institutionId}>
                        {u.institutionName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div>
              <label className="label-formal">Official Email</label>
              <input
                type="email"
                required
                value={newInst.officialEmail}
                onChange={(e) => setNewInst({ ...newInst, officialEmail: e.target.value })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Address</label>
              <input
                type="text"
                required
                value={newInst.address}
                onChange={(e) => setNewInst({ ...newInst, address: e.target.value })}
                className="input-formal"
              />
            </div>
            <button type="submit" className="btn-primary text-xs">
              Create &amp; Approve Institution
            </button>
          </form>
        </div>

        <div className="card-formal p-6">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-navy-800" />
            <h3 className="text-base font-bold text-navy-900">Create College / University Admin</h3>
          </div>
          <form onSubmit={handleCreateAdmin} className="mt-4 space-y-3">
            <div>
              <label className="label-formal">Administrator Full Name</label>
              <input
                type="text"
                required
                value={newAdmin.fullName}
                onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Official Email</label>
              <input
                type="email"
                required
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                className="input-formal"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-formal">Role</label>
                <select
                  value={newAdmin.role}
                  onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                  className="input-formal"
                >
                  <option value="COLLEGE_ADMIN">College Admin</option>
                  <option value="UNIVERSITY_ADMIN">University Admin</option>
                </select>
              </div>
              <div>
                <label className="label-formal">Institution</label>
                <select
                  required
                  value={newAdmin.institutionId}
                  onChange={(e) => setNewAdmin({ ...newAdmin, institutionId: e.target.value })}
                  className="input-formal"
                >
                  <option value="">Select Institution</option>
                  {institutions
                    .filter((i) =>
                      newAdmin.role === 'COLLEGE_ADMIN'
                        ? i.institutionType === 'COLLEGE'
                        : i.institutionType === 'UNIVERSITY'
                    )
                    .map((i) => (
                      <option key={i.institutionId} value={i.institutionId}>
                        {i.institutionName}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label-formal">Initial Password (min 8 chars, upper, lower, number, symbol)</label>
              <input
                type="password"
                required
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                className="input-formal"
              />
            </div>
            <button type="submit" className="btn-primary text-xs">
              Provision Admin Account
            </button>
          </form>
        </div>
      </div>

      {/* Existing Admin Accounts */}
      <div className="card-formal overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">Institutional &amp; System Administrators</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">User ID</th>
                <th className="px-5 py-3">Name &amp; Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Institution</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {admins.map((a) => (
                <tr key={a.userId}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{a.userId}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-navy-900">{a.fullName}</p>
                    <p className="text-xs text-slate-500">{a.email}</p>
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold text-slate-700">{a.role}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{a.institutionId || 'SYSTEM'}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={a.accountStatus} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    {a.role !== 'SUPER_ADMIN' &&
                      (a.accountStatus === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleAdminStatus(a.userId, 'SUSPENDED')}
                          className="rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAdminStatus(a.userId, 'ACTIVE')}
                          className="rounded border border-emerald-300 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                        >
                          Activate
                        </button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
