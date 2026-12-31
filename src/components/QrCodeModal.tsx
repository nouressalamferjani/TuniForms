import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, X } from 'lucide-react';

export const SHARED_APP_URL =
  'https://ais-pre-pu5ocwzr2g5mlpnhdclta5-5269979267.europe-west3.run.app';

export function getDefaultQrUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
    return window.location.origin;
  }
  return SHARED_APP_URL;
}

export function QrCodeCanvas({
  url = getDefaultQrUrl(),
  size = 240,
}: {
  url?: string;
  size?: number;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    const clean = url.trim();
    if (!clean) {
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(clean, {
      width: size * 2,
      margin: 4,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-slate-100 rounded-lg animate-pulse mx-auto"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code linking to ${url}`}
      width={size}
      height={size}
      className="rounded-lg border border-slate-200 bg-white mx-auto block"
    />
  );
}

export function QrCodeModal({
  url,
  onClose,
}: {
  url?: string;
  onClose: () => void;
}) {
  const [targetUrl, setTargetUrl] = useState(url || getDefaultQrUrl());
  const [copied, setCopied] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState('');

  useEffect(() => {
    let active = true;
    const clean = targetUrl.trim();
    if (!clean) {
      setDownloadUrl('');
      return;
    }
    QRCode.toDataURL(clean, {
      width: 640,
      margin: 4,
      color: { dark: '#0F172A', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((res) => {
        if (active) setDownloadUrl(res);
      })
      .catch(() => {
        if (active) setDownloadUrl('');
      });
    return () => {
      active = false;
    };
  }, [targetUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="qr-modal-title" className="text-base font-semibold text-slate-900">
            Scan to test on another device
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR code dialog"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 text-center space-y-4">
          <QrCodeCanvas url={targetUrl} size={224} />

          <div className="space-y-2 text-left">
            <label htmlFor="qr-url-input" className="block text-xs font-medium text-slate-700">
              Link encoded in QR code
            </label>
            <input
              id="qr-url-input"
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="w-full px-3 py-2 text-[11px] font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Publish the app first so the public link opens on phones without a 404 error.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy link'}
            </button>
            {downloadUrl && (
              <a
                href={downloadUrl}
                download="tuniforms-qr.png"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Save PNG
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
