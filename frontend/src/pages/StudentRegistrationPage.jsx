import { useState } from 'react';
import { CheckCircle2, UserPlus } from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { COLLEGE_NAV } from './CollegeDashboardPage';

export default function StudentRegistrationPage() {
  const [form, setForm] = useState({
    registrationNumber: '',
    fullName: '',
    dateOfBirth: '',
    department: '',
    course: '',
    admissionYear: new Date().getFullYear() - 4,
    graduationYear: new Date().getFullYear(),
    email: '',
    mobileNumber: '',
  });
  const [createdStudent, setCreatedStudent] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setCreatedStudent(null);
    try {
      const res = await api.post('/college/students', form);
      setCreatedStudent(res.data.student);
      setForm({
        registrationNumber: '',
        fullName: '',
        dateOfBirth: '',
        department: '',
        course: '',
        admissionYear: new Date().getFullYear() - 4,
        graduationYear: new Date().getFullYear(),
        email: '',
        mobileNumber: '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Student registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Student Registration"
      subtitle="Enroll a student under your institution and provision their SCVP account"
      navItems={COLLEGE_NAV}
    >
      <div className="card-formal max-w-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
          <UserPlus className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-bold text-navy-900">New Student Academic Record</h2>
        </div>

        {createdStudent && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Student Registered Successfully
            </div>
            <p className="mt-1 text-xs">
              Registration Number: <strong className="font-mono">{createdStudent.registrationNumber}</strong> •
              Initial Prototype Temporary Password: <strong>{createdStudent.fullName}</strong> (forced change on first
              login).
            </p>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-formal">Registration Number</label>
              <input
                type="text"
                required
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                className="input-formal font-mono uppercase"
                placeholder="e.g., STU2026015"
              />
            </div>
            <div>
              <label className="label-formal">Student Full Name (also initial temp password)</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="input-formal"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-formal">Date of Birth</label>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Admission Year</label>
              <input
                type="number"
                required
                value={form.admissionYear}
                onChange={(e) => setForm({ ...form, admissionYear: Number(e.target.value) })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Graduation Year</label>
              <input
                type="number"
                required
                value={form.graduationYear}
                onChange={(e) => setForm({ ...form, graduationYear: Number(e.target.value) })}
                className="input-formal"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-formal">Department</label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-formal"
                placeholder="Computer Science & Engineering"
              />
            </div>
            <div>
              <label className="label-formal">Course / Degree Program</label>
              <input
                type="text"
                required
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                className="input-formal"
                placeholder="B.Tech in Computer Science"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-formal">Student Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Mobile Number</label>
              <input
                type="text"
                required
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                className="input-formal"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Registering Student...' : 'Register Student'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
