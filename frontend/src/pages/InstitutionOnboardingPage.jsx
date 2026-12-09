import { useState } from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import api from '../api/client';

export default function InstitutionOnboardingPage() {
  const [form, setForm] = useState({
    institutionName: '',
    institutionType: 'COLLEGE',
    universityName: '',
    accreditationDetails: '',
    officialEmail: '',
    address: '',
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setResult(null);
    try {
      const res = await api.post('/auth/register/institution', form);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit onboarding request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 py-12">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <div className="card-formal p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <Building2 className="h-6 w-6 text-navy-800" />
            <div>
              <h1 className="text-xl font-bold text-navy-900">Institution Registration Request</h1>
              <p className="text-xs text-slate-500">
                Requests are reviewed and approved by the SCVP Super Administrator.
              </p>
            </div>
          </div>

          {result && (
            <div className="mt-5 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">{result.message}</p>
                <p className="mt-1 text-xs">
                  Reference ID: <span className="font-mono">{result.institution?.institutionId}</span> (Status:{' '}
                  {result.institution?.approvalStatus})
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="label-formal">Institution Name</label>
              <input
                type="text"
                required
                value={form.institutionName}
                onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                className="input-formal"
                placeholder="e.g., National Institute of Engineering"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-formal">Institution Type</label>
                <select
                  value={form.institutionType}
                  onChange={(e) => setForm({ ...form, institutionType: e.target.value })}
                  className="input-formal"
                >
                  <option value="COLLEGE">College</option>
                  <option value="UNIVERSITY">University</option>
                </select>
              </div>
              <div>
                <label className="label-formal">Affiliated University Name</label>
                <input
                  type="text"
                  value={form.universityName}
                  onChange={(e) => setForm({ ...form, universityName: e.target.value })}
                  className="input-formal"
                  placeholder="Required if College"
                />
              </div>
            </div>

            <div>
              <label className="label-formal">Official Institutional Email</label>
              <input
                type="email"
                required
                value={form.officialEmail}
                onChange={(e) => setForm({ ...form, officialEmail: e.target.value })}
                className="input-formal"
                placeholder="registrar@institution.edu"
              />
            </div>

            <div>
              <label className="label-formal">Accreditation Details (AICTE / UGC / NAAC)</label>
              <input
                type="text"
                value={form.accreditationDetails}
                onChange={(e) => setForm({ ...form, accreditationDetails: e.target.value })}
                className="input-formal"
              />
            </div>

            <div>
              <label className="label-formal">Campus Address</label>
              <textarea
                rows={2}
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-formal"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Submitting Request...' : 'Submit Institutional Application'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
