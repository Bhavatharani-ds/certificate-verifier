import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { useAuth, ROLE_DASHBOARD_PATHS } from '../context/AuthContext';

export function ForceChangePasswordPage() {
  const navigate = useNavigate();
  const { user, refreshSession } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      await refreshSession();
      navigate(ROLE_DASHBOARD_PATHS[user?.role] || '/dashboard/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card-formal w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <KeyRound className="h-6 w-6 text-navy-800" />
          <div>
            <h1 className="text-lg font-bold text-navy-900">Required Password Update</h1>
            <p className="text-xs text-slate-500">
              Replace your temporary prototype password before accessing official records.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="label-formal">Temporary / Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-formal"
              placeholder="Your initial temporary password (full name)"
            />
          </div>
          <div>
            <label className="label-formal">New Strong Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-formal"
              placeholder="Min 8 chars, upper, lower, number, symbol"
            />
          </div>
          <div>
            <label className="label-formal">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-formal"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Updating Password...' : 'Save Password & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [response, setResponse] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', { identifier });
      setResponse(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card-formal w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold text-navy-900">Forgot Password</h1>
        <p className="mt-1 text-xs text-slate-500">
          Enter your registered email or student registration number to generate a reset token.
        </p>

        {response && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
            <p>{response.message}</p>
            {response.prototypeResetToken && (
              <div className="mt-2 border-t border-emerald-200 pt-2 text-xs">
                <p className="font-semibold">Development Mode Reset Token:</p>
                <p className="mt-1 break-all font-mono">{response.prototypeResetToken}</p>
                <Link
                  to={`/reset-password?token=${response.prototypeResetToken}`}
                  className="mt-2 inline-block font-semibold text-navy-900 underline"
                >
                  Proceed to Reset Password &rarr;
                </Link>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="label-formal">Email or Registration Number</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="input-formal"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Generating...' : 'Request Password Reset'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card-formal w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold text-navy-900">Reset Password</h1>
        {done ? (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Password updated successfully!
            </div>
            <Link to="/login/student" className="btn-primary mt-4 w-full text-center">
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
            )}
            <div>
              <label className="label-formal">Reset Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input-formal font-mono text-xs"
              />
            </div>
            <div>
              <label className="label-formal">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-formal"
                placeholder="Min 8 chars, upper, lower, number, symbol"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
