import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Shield } from 'lucide-react';
import api from '../api/client';

export default function CaptchaWidget({ onChange }) {
  const [challenge, setChallenge] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/captcha');
      setChallenge(res.data);
      setAnswer('');
      onChange(null);
    } catch {
      setChallenge(null);
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge]);

  const handleAnswerChange = (val) => {
    setAnswer(val);
    if (!challenge || !val.trim()) {
      onChange(null);
      return;
    }
    onChange({
      captchaChallengeId: challenge.challengeId,
      captchaSignature: challenge.signature,
      captchaExpiresAt: challenge.expiresAt,
      captchaAnswer: val.trim(),
    });
  };

  return (
    <div className="rounded-md border border-slate-300 bg-slate-50 p-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-800">
          <Shield className="h-4 w-4" />
          Security CAPTCHA Verification
        </div>
        <button
          type="button"
          onClick={loadChallenge}
          disabled={loading}
          className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {challenge?.provider === 'builtin' ? (
        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="rounded border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-navy-900">
            {challenge.question}
          </div>
          <input
            type="text"
            inputMode="numeric"
            value={answer}
            onChange={(e) => handleAnswerChange(e.target.value)}
            placeholder="Enter answer"
            className="input-formal sm:w-40"
            required
          />
        </div>
      ) : (
        <p className="mt-2 text-xs text-slate-600">
          {loading ? 'Loading security verification...' : 'Security challenge ready.'}
        </p>
      )}
    </div>
  );
}
