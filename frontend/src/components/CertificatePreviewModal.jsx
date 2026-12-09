import { useEffect, useState } from 'react';
import { X, Download, ShieldCheck } from 'lucide-react';
import api from '../api/client';
import StatusBadge from './StatusBadge';

export default function CertificatePreviewModal({ certificate, fileEndpoint, onClose }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    async function loadFile() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(fileEndpoint, { responseType: 'blob' });
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setBlobUrl(objectUrl);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load certificate preview.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFile();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileEndpoint]);

  const handleDownload = async () => {
    try {
      const res = await api.get(`${fileEndpoint}?download=true`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${certificate.certificateId}-${certificate.originalFileName || 'certificate'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download certificate file.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-navy-800" />
            <div>
              <h3 className="text-sm font-bold text-navy-900">
                {certificate.certificateType} — {certificate.certificateId}
              </h3>
              <p className="text-xs text-slate-500">
                Reg No: {certificate.registrationNumber} • Version {certificate.versionNumber}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={certificate.certificateStatus} />
            <button onClick={handleDownload} className="btn-secondary py-1.5 text-xs" type="button">
              <Download className="h-4 w-4" />
              Download
            </button>
            <button
              onClick={onClose}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              type="button"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <p className="text-xs font-medium text-slate-600">
            SHA-256 Cryptographic Fingerprint (Read-Only):
          </p>
          <p className="mt-0.5 break-all font-mono text-xs text-navy-900">{certificate.originalFileHash}</p>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4">
          {loading ? (
            <div className="flex h-96 items-center justify-center text-sm text-slate-600">
              Loading secure certificate preview...
            </div>
          ) : error ? (
            <div className="rounded border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
          ) : certificate.mimeType === 'application/pdf' ? (
            <iframe
              src={blobUrl}
              title={`Preview ${certificate.certificateId}`}
              className="h-[60vh] w-full rounded border border-slate-300 bg-white"
            />
          ) : (
            <div className="flex justify-center">
              <img
                src={blobUrl}
                alt={certificate.certificateType}
                className="max-h-[60vh] rounded border border-slate-300 bg-white object-contain"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
