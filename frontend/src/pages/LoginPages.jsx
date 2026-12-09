import { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, GraduationCap, Building2, Landmark, Briefcase, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import { useAuth, ROLE_DASHBOARD_PATHS } from '../context/AuthContext';
import CaptchaWidget from '../components/CaptchaWidget';

function RoleLoginShell({
  title,
  subtitle,
  icon,
  endpoint,
  identifierLabel,
  identifierPlaceholder,
  requireCaptcha = false,
  demoHint,
  extraFooter,
}) {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [captchaPayload, setCaptchaPayload] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCaptchaChange = useCallback((val) => {
    setCaptchaPayload(val);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (requireCaptcha && !captchaPayload) {
      setError('Please complete the CAPTCHA security verification.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        identifier,
        password,
        ...(requireCaptcha ? captchaPayload : {}),
      };
      const res = await api.post(endpoint, payload);
      setSession(res.data.token, res.data.user);

      if (res.data.user.mustChangePassword) {
        navigate('/student/change-password');
      } else {
        navigate(ROLE_DASHBOARD_PATHS[res.data.user.role] || '/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card-formal w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-800 text-white">{icon}</div>
          <div>
            <h1 className="text-xl font-bold text-navy-900">{title}</h1>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        {demoHint && (
          <div className="mt-4 rounded-md border border-navy-200 bg-navy-50 p-3 text-xs text-navy-900">
            <span className="font-semibold">Demo Credentials:</span> {demoHint}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="label-formal">{identifierLabel}</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={identifierPlaceholder}
              className="input-formal"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="label-formal">Password</label>
              <Link to="/forgot-password" className="mb-1.5 text-xs font-medium text-navy-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input-formal"
            />
          </div>

          {requireCaptcha && <CaptchaWidget onChange={handleCaptchaChange} />}

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            <Lock className="h-4 w-4" />
            {submitting ? 'Authenticating...' : 'Sign In Securely'}
          </button>
        </form>

        {extraFooter}
      </div>
    </div>
  );
}

export function StudentLoginPage() {
  return (
    <RoleLoginShell
      title="Student Portal Login"
      subtitle="Read-only access to official verified academic credentials"
      icon={<GraduationCap className="h-5 w-5" />}
      endpoint="/auth/login/student"
      identifierLabel="Registration Number"
      identifierPlaceholder="e.g., STU2026001"
      demoHint="Active: STU2026001 / Student@2026! | First-login test: STU2026002 / Priya Nair"
      extraFooter={
        <p className="mt-4 text-center text-xs text-slate-500">
          First-time student login uses your full name as the temporary password. You will be prompted to set a strong
          password immediately.
        </p>
      }
    />
  );
}

export function CollegeLoginPage() {
  return (
    <RoleLoginShell
      title="College Administrator Login"
      subtitle="Manage student records and issue SHA-256 anchored certificates"
      icon={<Building2 className="h-5 w-5" />}
      endpoint="/auth/login/college"
      identifierLabel="Official College Admin Email"
      identifierPlaceholder="collegeadmin@stxavier.edu"
      demoHint="collegeadmin@stxavier.edu / College@2026!"
      extraFooter={
        <p className="mt-4 text-center text-xs text-slate-500">
          New institution?{' '}
          <Link to="/register/institution" className="font-semibold text-navy-800 hover:underline">
            Apply for institutional onboarding
          </Link>
        </p>
      }
    />
  );
}

export function UniversityLoginPage() {
  return (
    <RoleLoginShell
      title="University Administrator Login"
      subtitle="Verify affiliated college submissions and monitor compliance"
      icon={<Landmark className="h-5 w-5" />}
      endpoint="/auth/login/university"
      identifierLabel="Official University Admin Email"
      identifierPlaceholder="uniadmin@ntu.edu"
      demoHint="uniadmin@ntu.edu / UniAdmin@2026!"
    />
  );
}

export function SuperAdminLoginPage() {
  return (
    <RoleLoginShell
      title="Super Administrator Login"
      subtitle="Central governance, institution approvals, and audit oversight"
      icon={<ShieldAlert className="h-5 w-5" />}
      endpoint="/auth/login/super-admin"
      identifierLabel="Super Admin Email"
      identifierPlaceholder="superadmin@scvp.edu"
      demoHint="superadmin@scvp.edu / Admin@SCVP2026!"
    />
  );
}

export function CompanyLoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [regForm, setRegForm] = useState({ fullName: '', companyName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login/company', loginForm);
      setSession(res.data.token, res.data.user);
      navigate('/dashboard/company');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register/company', regForm);
      setSession(res.data.token, res.data.user);
      navigate('/dashboard/company');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card-formal w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-800 text-white">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900">Company &amp; Recruiter Portal</h1>
            <p className="text-xs text-slate-500">Verify candidate certificates and SHA-256 authenticity</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 rounded-md border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded py-1.5 text-xs font-semibold ${
              mode === 'login' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Company Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded py-1.5 text-xs font-semibold ${
              mode === 'register' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Register Company
          </button>
        </div>

        {mode === 'login' && (
          <div className="mt-4 rounded-md border border-navy-200 bg-navy-50 p-3 text-xs text-navy-900">
            <span className="font-semibold">Demo Credentials:</span> hr@apexglobal.com / Company@2026!
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="label-formal">Corporate Email</label>
              <input
                type="email"
                required
                value={loginForm.identifier}
                onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                className="input-formal"
                placeholder="hr@company.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="label-formal">Password</label>
                <Link to="/forgot-password" className="mb-1.5 text-xs font-medium text-navy-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="input-formal"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Signing In...' : 'Sign In to Verification Portal'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="mt-5 space-y-4">
            <div>
              <label className="label-formal">Recruiter Full Name</label>
              <input
                type="text"
                required
                value={regForm.fullName}
                onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Company / Organization Name</label>
              <input
                type="text"
                required
                value={regForm.companyName}
                onChange={(e) => setRegForm({ ...regForm, companyName: e.target.value })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Corporate Email</label>
              <input
                type="email"
                required
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                className="input-formal"
              />
            </div>
            <div>
              <label className="label-formal">Password (min 8 chars, upper, lower, number, symbol)</label>
              <input
                type="password"
                required
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                className="input-formal"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Creating Account...' : 'Create Company Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
