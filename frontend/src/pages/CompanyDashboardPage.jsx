import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShieldCheck, Upload, UserCheck, History } from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';

export default function CompanyDashboardPage() {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState('registrationNumber');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState('');

  // Quick verification form
  const [verifyCertId, setVerifyCertId] = useState('');
  const [verifyRegNo, setVerifyRegNo] = useState('');
  const [verifyFile, setVerifyFile] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  const [history, setHistory] = useState([]);
  const [consentMsg, setConsentMsg] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      const res = await api.get('/company/history');
      setHistory(res.data.verificationLogs || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchError('');
    setSearchResult(null);
    setConsentMsg('');
    try {
      const params =
        searchMode === 'registrationNumber'
          ? { registrationNumber: searchQuery }
          : { certificateId: searchQuery };
      const res = await api.get('/company/search', { params });
      setSearchResult(res.data);
    } catch (err) {
      setSearchError(err.response?.data?.message || 'No matching record found.');
    }
  };

  const handleRequestConsent = async (registrationNumber) => {
    setConsentMsg('');
    try {
      const res = await api.post('/company/consent-request', {
        registrationNumber,
        purpose: 'Pre-Employment Academic Credential Verification',
      });
      setConsentMsg(res.data.message);
    } catch (err) {
      setSearchError(err.response?.data?.message || 'Unable to request student consent.');
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setVerifyError('');
    setVerifying(true);
    try {
      const fd = new FormData();
      fd.append('certificateId', verifyCertId.trim());
      if (verifyRegNo.trim()) fd.append('registrationNumber', verifyRegNo.trim());
      if (verifyFile) fd.append('certificateFile', verifyFile);

      const res = await api.post('/company/verify', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      loadHistory();
      navigate(`/verification/results/${encodeURIComponent(verifyCertId.trim())}`, {
        state: { verificationResponse: res.data },
      });
    } catch (err) {
      setVerifyError(err.response?.data?.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <DashboardLayout
      title="Company & Recruiter Verification Dashboard"
      subtitle="Verify academic certificate authenticity using official registry records and SHA-256 byte comparison"
    >
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Search Student / Certificate */}
        <div className="card-formal p-6">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Search className="h-5 w-5 text-navy-800" />
            <h2 className="text-base font-bold text-navy-900">Search Student or Certificate</h2>
          </div>
          <form onSubmit={handleSearch} className="mt-4 space-y-3">
            <div className="flex gap-2">
              <select
                value={searchMode}
                onChange={(e) => setSearchMode(e.target.value)}
                className="input-formal w-48"
              >
                <option value="registrationNumber">Registration No.</option>
                <option value="certificateId">Certificate ID</option>
              </select>
              <input
                type="text"
                required
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchMode === 'registrationNumber' ? 'e.g., STU2026001' : 'e.g., CERT-SC-2026-00001'}
                className="input-formal font-mono uppercase"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              Search Official Registry
            </button>
          </form>

          {searchError && (
            <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {searchError}
            </div>
          )}

          {consentMsg && (
            <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {consentMsg}
            </div>
          )}

          {searchResult && (
            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
              <div className="rounded-md bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-navy-900">{searchResult.student.fullName}</h3>
                    <p className="font-mono text-xs text-slate-600">
                      {searchResult.student.registrationNumber} • {searchResult.student.course}
                    </p>
                  </div>
                  <StatusBadge status={searchResult.student.consentStatus} />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <p>
                    <strong>Institution:</strong> {searchResult.student.institutionName}
                  </p>
                  <p>
                    <strong>University:</strong> {searchResult.student.universityName}
                  </p>
                  <p>
                    <strong>Department:</strong> {searchResult.student.department}
                  </p>
                  <p>
                    <strong>Completion Year:</strong> {searchResult.student.graduationYear}
                  </p>
                </div>

                {searchResult.student.detailedRecordAvailable ? (
                  <div className="mt-3 border-t border-slate-200 pt-2 text-xs text-emerald-800">
                    <strong>Consent Granted:</strong> Email: {searchResult.student.email} | Mobile:{' '}
                    {searchResult.student.mobileNumber}
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
                    <span className="text-xs text-slate-500">
                      Personal details masked for student privacy.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRequestConsent(searchResult.student.registrationNumber)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:underline"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Request Student Consent
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Registered Certificates ({searchResult.certificates.length})
                </p>
                {searchResult.certificates.map((c) => (
                  <div
                    key={c.certificateId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-navy-900">{c.certificateId}</p>
                      <p className="text-slate-600">
                        {c.certificateType} • {c.institutionName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={c.certificateStatus} />
                      <button
                        type="button"
                        onClick={() => {
                          setVerifyCertId(c.certificateId);
                          setVerifyRegNo(searchResult.student.registrationNumber);
                        }}
                        className="rounded border border-navy-300 px-2.5 py-1 font-semibold text-navy-800 hover:bg-navy-50"
                      >
                        Select to Verify
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Certificate Authenticity Check (SHA-256) */}
        <div className="card-formal p-6">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <ShieldCheck className="h-5 w-5 text-navy-800" />
            <h2 className="text-base font-bold text-navy-900">Verify Certificate Authenticity</h2>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Enter the Certificate ID and optionally upload the candidate’s PDF/image to verify its SHA-256 hash against
            the official database.
          </p>

          {verifyError && (
            <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {verifyError}
            </div>
          )}

          <form onSubmit={handleVerifySubmit} className="mt-4 space-y-4">
            <div>
              <label className="label-formal">Certificate ID</label>
              <input
                type="text"
                required
                value={verifyCertId}
                onChange={(e) => setVerifyCertId(e.target.value)}
                placeholder="e.g., CERT-SC-2026-00001"
                className="input-formal font-mono uppercase"
              />
            </div>
            <div>
              <label className="label-formal">Student Registration Number (Optional Cross-Check)</label>
              <input
                type="text"
                value={verifyRegNo}
                onChange={(e) => setVerifyRegNo(e.target.value)}
                placeholder="e.g., STU2026001"
                className="input-formal font-mono uppercase"
              />
            </div>
            <div>
              <label className="label-formal">Candidate Certificate File (Optional SHA-256 Byte Check)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setVerifyFile(e.target.files?.[0] || null)}
                className="input-formal"
              />
              <p className="mt-1 text-xs text-slate-500">
                If even 1 byte differs from the official file, SCVP flags an INVALID hash mismatch.
              </p>
            </div>
            <button type="submit" disabled={verifying} className="btn-primary w-full">
              <Upload className="h-4 w-4" />
              {verifying ? 'Verifying Cryptographic Hash...' : 'Run Official Verification'}
            </button>
          </form>
        </div>
      </div>

      {/* Verification History */}
      <div className="card-formal mt-8 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
          <History className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-bold text-navy-900">Your Verification History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Verification ID</th>
                <th className="px-5 py-3">Certificate ID</th>
                <th className="px-5 py-3">Reg. No</th>
                <th className="px-5 py-3">Hash Checked</th>
                <th className="px-5 py-3">Result</th>
                <th className="px-5 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {history.map((h) => (
                <tr key={h.verificationId}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{h.verificationId}</td>
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-navy-900">{h.certificateId}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{h.registrationNumber || '—'}</td>
                  <td className="px-5 py-3 text-xs">{h.hashChecked ? 'Yes (SHA-256)' : 'Registry Only'}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={h.verificationResult} />
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500">{new Date(h.timestamp).toLocaleString()}</td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-center text-slate-500">
                    No verifications performed yet.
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
