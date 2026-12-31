import React, { useState } from 'react';
import { Database, ExternalLink, Trash2 } from 'lucide-react';
import { getDefaultQrUrl, QrCodeCanvas } from './QrCodeModal';
import {
  CARRIER_MAP,
  RedemptionRequest,
  StudentForm,
  formatDateShort,
  formatPhoneTn,
} from '../types';

interface AdminQueueSectionProps {
  redemptions: RedemptionRequest[];
  allForms: StudentForm[];
  loading: boolean;
  onUpdateRedemption: (
    redemption: RedemptionRequest,
    decision: 'fulfilled' | 'rejected',
    note: string
  ) => Promise<void>;
  onApproveForm: (formId: string) => Promise<void>;
  onToggleFormStatus: (form: StudentForm) => Promise<void>;
  onDeleteForm: (formId: string) => Promise<void>;
  onSeedSamples: () => Promise<void>;
}

export function AdminQueueSection({
  redemptions,
  allForms,
  loading,
  onUpdateRedemption,
  onApproveForm,
  onToggleFormStatus,
  onDeleteForm,
  onSeedSamples,
}: AdminQueueSectionProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const pendingCount = redemptions.filter((r) => r.status === 'pending').length;
  const pendingReviewForms = allForms.filter((f) => f.status === 'pending_review');

  const handleApprove = async (formId: string) => {
    setBusyId(formId);
    try {
      await onApproveForm(formId);
    } finally {
      setBusyId(null);
    }
  };

  const handleDecision = async (req: RedemptionRequest, decision: 'fulfilled' | 'rejected') => {
    setBusyId(req.id);
    try {
      await onUpdateRedemption(req, decision, notes[req.id] || '');
    } finally {
      setBusyId(null);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSamples();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Admin queue</h2>
          <p className="text-sm text-slate-600 mt-1">
            {pendingReviewForms.length} external form{' '}
            {pendingReviewForms.length === 1 ? 'link' : 'links'} awaiting review · {pendingCount}{' '}
            pending mobile top-ups.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSeed}
          disabled={seeding}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Database className="w-4 h-4" />
          {seeding ? 'Loading samples...' : 'Load 5 sample surveys'}
        </button>
      </div>

      {/* Scan to test on another device */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-center gap-5">
        <div className="shrink-0">
          <QrCodeCanvas url={getDefaultQrUrl()} size={136} />
        </div>
        <div className="space-y-1.5 text-center sm:text-left min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">
            Scan to test on another device
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-md">
            Publish the app first so the public link opens on phones without a 404 error, then scan
            with a second device and sign in with another Google account.
          </p>
          <p className="text-[11px] font-mono text-slate-500 break-all">{getDefaultQrUrl()}</p>
        </div>
      </div>

      {/* Pending External Form Links */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          External form links pending review ({pendingReviewForms.length})
        </h3>
        {pendingReviewForms.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-slate-600">
              No external student links are waiting for review right now.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {pendingReviewForms.map((f) => (
              <div
                key={f.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{f.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{f.institution}</span>
                    <span aria-hidden="true">·</span>
                    <span>By {f.creatorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateShort(f.createdAt)}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">{f.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2">{f.description}</p>
                  <a
                    href={f.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-700 hover:text-blue-800 break-all pt-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    {f.externalUrl}
                  </a>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === f.id}
                    onClick={() => handleApprove(f.id)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    Approve & publish
                  </button>
                  <button
                    type="button"
                    disabled={busyId === f.id}
                    onClick={() => onDeleteForm(f.id)}
                    className="px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Redemptions Table */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Mobile top-up requests</h3>
        {loading ? (
          <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ) : redemptions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-slate-600">No redemption requests have been filed yet.</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {redemptions.map((req) => (
              <div key={req.id} className="p-5 flex flex-col lg:flex-row lg:items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-medium text-slate-900">
                      {CARRIER_MAP[req.carrier].name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      +216 {formatPhoneTn(req.phoneNumber)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{req.creditAmountTnd} TND</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateShort(req.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-700">
                    {req.userName} ({req.userEmail})
                  </p>
                  {req.status !== 'pending' && req.fulfillmentNote && (
                    <p className="text-xs text-slate-500 mt-1">Note: {req.fulfillmentNote}</p>
                  )}
                </div>

                {req.status === 'pending' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={notes[req.id] || ''}
                      maxLength={240}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Voucher code or note..."
                      className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-48 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req, 'fulfilled')}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      Mark fulfilled
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req, 'rejected')}
                      className="px-3.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      Reject & refund
                    </button>
                  </div>
                ) : (
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      req.status === 'fulfilled' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {req.status === 'fulfilled' ? 'Fulfilled' : 'Rejected (refunded)'}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All Forms Moderation */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          All student forms ({allForms.length})
        </h3>
        {allForms.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-slate-600">No forms published yet.</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                <tr>
                  <th className="py-3 px-4">Survey</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4 text-right">Responses</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {allForms.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{f.title}</p>
                      <p className="text-xs text-slate-500">
                        {f.category} · {f.institution}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {f.creatorName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {f.responseCount}/{f.targetResponses}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          f.status === 'open'
                            ? 'text-emerald-700'
                            : f.status === 'pending_review'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }
                      >
                        {f.status === 'open'
                          ? 'Open'
                          : f.status === 'pending_review'
                            ? 'Pending review'
                            : 'Closed'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            f.status === 'pending_review'
                              ? handleApprove(f.id)
                              : onToggleFormStatus(f)
                          }
                          className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                        >
                          {f.status === 'open'
                            ? 'Close'
                            : f.status === 'pending_review'
                              ? 'Approve'
                              : 'Reopen'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteForm(f.id)}
                          aria-label={`Delete ${f.title}`}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
