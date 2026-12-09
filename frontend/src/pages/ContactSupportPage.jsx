import { useState } from 'react';
import { Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import api from '../api/client';

export default function ContactSupportPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    organization: '',
    category: 'GENERAL',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setTicketId('');
    try {
      const res = await api.post('/public/support', form);
      setTicketId(res.data.ticketId);
      setForm({
        fullName: '',
        email: '',
        organization: '',
        category: 'GENERAL',
        subject: '',
        message: '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit support inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-navy-900">Contact &amp; Support</h1>
        <p className="mt-2 text-sm text-slate-600">
          Reach out to the SCVP Governance Team for institutional onboarding, verification disputes, or account support.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4">
            <div className="card-formal p-5">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-navy-800" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Helpdesk Email</p>
                  <p className="text-sm font-medium text-navy-900">support@scvp-portal.edu</p>
                </div>
              </div>
            </div>
            <div className="card-formal p-5">
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-navy-800" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Verification Desk</p>
                  <p className="text-sm font-medium text-navy-900">+91-11-2400-8899</p>
                </div>
              </div>
            </div>
            <div className="card-formal p-5">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-navy-800" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Central Registry Office</p>
                  <p className="text-sm font-medium text-navy-900">Academic Trust Wing, Sector 14, New Delhi</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card-formal p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold text-navy-900">Submit a Support Ticket</h2>
            {ticketId && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>
                  Support ticket <strong>{ticketId}</strong> has been logged. Our team will respond via email.
                </span>
              </div>
            )}
            {error && (
              <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-formal">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="input-formal"
                  />
                </div>
                <div>
                  <label className="label-formal">Official Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-formal"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-formal">Organization / College</label>
                  <input
                    type="text"
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    className="input-formal"
                  />
                </div>
                <div>
                  <label className="label-formal">Inquiry Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input-formal"
                  >
                    <option value="GENERAL">General Support</option>
                    <option value="VERIFICATION_ISSUE">Verification Dispute</option>
                    <option value="INSTITUTION_ONBOARDING">Institution Onboarding</option>
                    <option value="ACCOUNT_SUPPORT">Account / Password Support</option>
                    <option value="SECURITY_REPORT">Security Incident Report</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label-formal">Subject</label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="input-formal"
                />
              </div>

              <div>
                <label className="label-formal">Message</label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="input-formal"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Submitting...' : 'Submit Support Request'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
