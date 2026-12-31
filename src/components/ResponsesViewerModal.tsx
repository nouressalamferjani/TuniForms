import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { fetchResponsesForForm } from '../services/firestoreService';
import { FormResponse, StudentForm, formatDateShort } from '../types';

interface ResponsesViewerModalProps {
  form: StudentForm;
  onClose: () => void;
}

export function ResponsesViewerModal({ form, onClose }: ResponsesViewerModalProps) {
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchResponsesForForm(form.id, form.creatorId)
      .then((rows) => {
        if (active) setResponses(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load responses.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form.id, form.creatorId]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="responses-viewer-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 mb-1">
              {responses.length} responses recorded · {form.institution}
            </p>
            <h2
              id="responses-viewer-title"
              className="text-lg font-semibold text-slate-900 leading-snug"
            >
              {form.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close responses viewer"
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-6 overflow-y-auto flex-1 space-y-6">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-4">
              {error}
            </p>
          ) : responses.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-900">No responses submitted yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Responses from other students will appear here as soon as they submit.
              </p>
            </div>
          ) : form.formMode === 'external' ? (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Responder</th>
                    <th className="py-3 px-4">Confirmation</th>
                    <th className="py-3 px-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {responses.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-medium text-slate-900">{r.responderName}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {r.externalConfirmed ? 'Confirmed external submission' : 'Pending'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {formatDateShort(r.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            form.questions.map((q, idx) => {
              const answersForQ = responses
                .map((r) => ({
                  responderName: r.responderName,
                  date: r.createdAt,
                  value: r.answers.find((a) => a.questionId === q.id)?.value || '',
                }))
                .filter((a) => a.value.length > 0);

              return (
                <div key={q.id} className="border border-slate-200 rounded-xl p-5 space-y-4">
                  <div>
                    <p className="text-xs font-mono text-slate-400 mb-1">
                      Question {idx + 1} · {answersForQ.length} answers
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900">{q.prompt}</h3>
                  </div>

                  {q.type === 'single_choice' && (
                    <div className="space-y-2.5">
                      {q.options.map((opt) => {
                        const count = answersForQ.filter((a) => a.value === opt).length;
                        const pct =
                          answersForQ.length > 0
                            ? Math.round((count / answersForQ.length) * 100)
                            : 0;
                        return (
                          <div key={opt} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-700">{opt}</span>
                              <span className="font-mono text-slate-500 tabular-nums">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'rating' && (
                    <div className="space-y-2">
                      {(() => {
                        const nums = answersForQ
                          .map((a) => Number(a.value))
                          .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 5);
                        const avg =
                          nums.length > 0
                            ? (nums.reduce((s, n) => s + n, 0) / nums.length).toFixed(1)
                            : '0.0';
                        return (
                          <p className="text-sm text-slate-700">
                            Average rating:{' '}
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {avg} / 5.0
                            </span>
                          </p>
                        );
                      })()}
                    </div>
                  )}

                  {(q.type === 'short_text' || q.type === 'long_text') && (
                    <ul className="divide-y divide-slate-100">
                      {answersForQ.map((a, i) => (
                        <li key={i} className="py-2.5 text-sm">
                          <p className="text-slate-800 leading-relaxed">{a.value}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {a.responderName} · {formatDateShort(a.date)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
