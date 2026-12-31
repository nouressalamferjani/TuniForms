import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, X } from 'lucide-react';
import {
  FORM_REWARD_XP,
  FormAnswer,
  REDEEM_THRESHOLD_XP,
  StudentForm,
  formatXp,
} from '../types';

interface FormResponderModalProps {
  form: StudentForm;
  isOwnForm: boolean;
  alreadyAnswered: boolean;
  currentXp: number;
  onClose: () => void;
  onSubmit: (answers: FormAnswer[], externalConfirmed: boolean) => Promise<void>;
}

export function FormResponderModal({
  form,
  isOwnForm,
  alreadyAnswered,
  currentXp,
  onClose,
  onSubmit,
}: FormResponderModalProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [externalConfirmed, setExternalConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const readOnly = isOwnForm || alreadyAnswered;

  const handleSetValue = (questionId: string, value: string) => {
    setValues((prev) => ({ ...prev, [questionId]: value }));
    if (error) setError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;

    if (form.formMode === 'external') {
      if (!externalConfirmed) {
        setError('Please confirm that you completed and submitted the external form.');
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        await onSubmit([], true);
        setCompleted(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to record your submission.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    for (const q of form.questions) {
      if (q.required && !(values[q.id] || '').trim()) {
        setError(`Please answer: "${q.prompt}"`);
        return;
      }
    }

    const answers: FormAnswer[] = form.questions.map((q) => ({
      questionId: q.id,
      prompt: q.prompt,
      value: (values[q.id] || '').trim(),
    }));

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(answers, false);
      setCompleted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your response.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="responder-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
              <span>{form.category}</span>
              <span aria-hidden="true">·</span>
              <span>{form.institution}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-blue-700 font-semibold">
                +{FORM_REWARD_XP} XP
              </span>
            </div>
            <h2
              id="responder-modal-title"
              className="text-lg font-semibold text-slate-900 leading-snug"
            >
              {form.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-6 overflow-y-auto flex-1">
          {completed ? (
            <div className="py-8 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900">
                Response submitted — +{FORM_REWARD_XP} XP added
              </h3>
              <p className="text-sm text-slate-600 mt-2 max-w-sm mx-auto leading-relaxed">
                Your new balance is{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatXp(currentXp)} XP
                </span>
                .{' '}
                {currentXp >= REDEEM_THRESHOLD_XP
                  ? 'You have enough XP to redeem mobile credit right now.'
                  : `${formatXp(REDEEM_THRESHOLD_XP - currentXp)} XP left to unlock a 5 TND recharge.`}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                Back to forms
              </button>
            </div>
          ) : (
            <form id="form-responder" onSubmit={handleFormSubmit} className="space-y-6">
              <p className="text-sm text-slate-600 leading-relaxed">{form.description}</p>

              {isOwnForm && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-700">
                  Preview mode: you published this survey, so you cannot earn XP by responding to
                  your own form.
                </div>
              )}

              {alreadyAnswered && !isOwnForm && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-sm text-emerald-800">
                  You already responded to this form and earned +{FORM_REWARD_XP} XP.
                </div>
              )}

              {form.formMode === 'external' ? (
                <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Step 1: Complete the external student form
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Open the survey in a new tab, answer all questions, and submit it there.
                    </p>
                    <a
                      href={form.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 mt-3 px-4 py-2 text-sm font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      Open external survey
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  {!readOnly && (
                    <div className="pt-4 border-t border-slate-200">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={externalConfirmed}
                          onChange={(e) => {
                            setExternalConfirmed(e.target.checked);
                            if (error) setError(null);
                          }}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                        />
                        <span className="text-sm text-slate-700 leading-relaxed">
                          Step 2: I confirm that I genuinely completed and submitted the student
                          form linked above.
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {form.questions.map((q, index) => (
                    <div key={q.id} className="space-y-2.5">
                      <label className="block text-sm font-medium text-slate-900">
                        <span className="font-mono text-xs text-slate-400 mr-2">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {q.prompt}
                        {q.required && <span className="text-red-600 ml-1">*</span>}
                      </label>

                      {q.type === 'short_text' && (
                        <input
                          type="text"
                          disabled={readOnly}
                          value={values[q.id] || ''}
                          maxLength={240}
                          onChange={(e) => handleSetValue(q.id, e.target.value)}
                          placeholder="Type your answer..."
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      )}

                      {q.type === 'long_text' && (
                        <textarea
                          rows={3}
                          disabled={readOnly}
                          value={values[q.id] || ''}
                          maxLength={600}
                          onChange={(e) => handleSetValue(q.id, e.target.value)}
                          placeholder="Share your thoughts..."
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50 disabled:text-slate-500 resize-none"
                        />
                      )}

                      {q.type === 'single_choice' && (
                        <div className="space-y-2">
                          {q.options.map((opt) => {
                            const selected = values[q.id] === opt;
                            return (
                              <label
                                key={opt}
                                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                                  readOnly ? 'cursor-default opacity-75' : 'cursor-pointer'
                                } ${
                                  selected
                                    ? 'border-blue-600 bg-blue-50/70 text-slate-900 font-medium'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`q-${q.id}`}
                                  disabled={readOnly}
                                  checked={selected}
                                  onChange={() => handleSetValue(q.id, opt)}
                                  className="h-4 w-4 text-blue-700 border-slate-300"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'rating' && (
                        <div className="flex items-center gap-2">
                          {['1', '2', '3', '4', '5'].map((num) => {
                            const active = values[q.id] === num;
                            return (
                              <button
                                key={num}
                                type="button"
                                disabled={readOnly}
                                onClick={() => handleSetValue(q.id, num)}
                                className={`w-11 h-11 rounded-lg border font-mono text-sm font-medium transition-colors tabular-nums ${
                                  readOnly ? 'cursor-default opacity-70' : 'cursor-pointer'
                                } ${
                                  active
                                    ? 'bg-blue-700 border-blue-700 text-white'
                                    : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                                }`}
                              >
                                {num}
                              </button>
                            );
                          })}
                          <span className="text-xs text-slate-500 ml-2">1 (low) to 5 (high)</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Footer */}
        {!completed && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              Submitted by {form.creatorName} · {form.estimatedMinutes} min
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
              >
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {!readOnly && (
                <button
                  type="submit"
                  form="form-responder"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {submitting ? 'Submitting...' : `Submit & earn +${FORM_REWARD_XP} XP`}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
