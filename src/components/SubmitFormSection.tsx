import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CreateFormInput } from '../services/firestoreService';
import {
  FORM_CATEGORIES,
  FORM_REWARD_XP,
  FormCategory,
  FormMode,
  FormQuestion,
  QuestionType,
} from '../types';

interface SubmitFormSectionProps {
  onCreateForm: (input: CreateFormInput) => Promise<void>;
  onPublished: () => void;
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'single_choice', label: 'Single choice' },
  { value: 'rating', label: 'Rating (1–5)' },
  { value: 'short_text', label: 'Short text' },
  { value: 'long_text', label: 'Long text' },
];

export function SubmitFormSection({ onCreateForm, onPublished }: SubmitFormSectionProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [institution, setInstitution] = useState('');
  const [category, setCategory] = useState<FormCategory>('Academic');
  const [formMode, setFormMode] = useState<FormMode>('native');
  const [externalUrl, setExternalUrl] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(3);
  const [targetResponses, setTargetResponses] = useState(100);
  const [questions, setQuestions] = useState<FormQuestion[]>([
    {
      id: 'q1',
      prompt: '',
      type: 'single_choice',
      required: true,
      options: ['Option 1', 'Option 2'],
    },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addQuestion = () => {
    if (questions.length >= 15) return;
    setQuestions((prev) => [
      ...prev,
      {
        id: `q${Date.now()}`,
        prompt: '',
        type: 'short_text',
        required: true,
        options: [],
      },
    ]);
  };

  const removeQuestion = (id: string) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const updateQuestion = (id: string, patch: Partial<FormQuestion>) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const next = { ...q, ...patch };
        if (patch.type === 'single_choice' && next.options.length < 2) {
          next.options = ['Option 1', 'Option 2'];
        }
        return next;
      })
    );
  };

  const updateOption = (qId: string, optIdx: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q;
        const options = [...q.options];
        options[optIdx] = value;
        return { ...q, options };
      })
    );
  };

  const addOption = (qId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || q.options.length >= 8) return q;
        return { ...q, options: [...q.options, ''] };
      })
    );
  };

  const removeOption = (qId: string, optIdx: number) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || q.options.length <= 2) return q;
        return { ...q, options: q.options.filter((_, i) => i !== optIdx) };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Please enter a survey title (at least 3 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please write a brief description (at least 10 characters).');
      return;
    }
    if (institution.trim().length < 2) {
      setError('Please enter your university, faculty, or school name.');
      return;
    }

    if (formMode === 'external') {
      const trimmedUrl = externalUrl.trim();
      if (!trimmedUrl.startsWith('https://') || trimmedUrl.length < 10) {
        setError('External form URL must start with https:// (e.g. Google Forms or Microsoft Forms).');
        return;
      }
    } else {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (!q.prompt.trim()) {
          setError(`Question ${i + 1} needs a question prompt.`);
          return;
        }
        if (q.type === 'single_choice') {
          const validOpts = q.options.map((o) => o.trim()).filter(Boolean);
          if (validOpts.length < 2) {
            setError(`Question ${i + 1} needs at least two answer choices.`);
            return;
          }
        }
      }
    }

    setSubmitting(true);
    try {
      await onCreateForm({
        title,
        description,
        institution,
        category,
        formMode,
        externalUrl,
        questions,
        estimatedMinutes,
        targetResponses,
      });
      setTitle('');
      setDescription('');
      setInstitution('');
      setExternalUrl('');
      setQuestions([
        {
          id: 'q1',
          prompt: '',
          type: 'single_choice',
          required: true,
          options: ['Option 1', 'Option 2'],
        },
      ]);
      onPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish form.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Submit a student form</h2>
        <p className="text-sm text-slate-600 mt-1">
          Build your questions here for instant publishing and verified responses, or send an
          existing form link for quick admin review before it goes live.
        </p>
      </div>

      {/* Mode Switch */}
      <div className="space-y-2">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-lg gap-1">
          <button
            type="button"
            onClick={() => setFormMode('native')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              formMode === 'native'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Build questions here (Recommended)
          </button>
          <button
            type="button"
            onClick={() => setFormMode('external')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              formMode === 'external'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Send external link for review
          </button>
        </div>
        <p className="text-xs text-slate-500">
          {formMode === 'native'
            ? `Goes live immediately. Every submitted answer is verified in TuniForms before responders earn +${FORM_REWARD_XP} XP.`
            : 'Sent to the Admin Queue first so the link can be checked and approved before responders see it.'}
        </p>
      </div>

      {/* Basic Details */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-semibold text-slate-900">Survey details</h3>

        <div className="space-y-1.5">
          <label htmlFor="form-title" className="block text-sm font-medium text-slate-700">
            Title
          </label>
          <input
            id="form-title"
            type="text"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Student Perceptions of Hybrid Lectures in Tunis"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="form-desc" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="form-desc"
            rows={3}
            value={description}
            maxLength={600}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Briefly explain your research topic and who should respond."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="form-inst" className="block text-sm font-medium text-slate-700">
              University or school
            </label>
            <input
              id="form-inst"
              type="text"
              value={institution}
              maxLength={120}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g. INSAT, IHEC, ENIS, FST"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="form-cat" className="block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="form-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as FormCategory)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {FORM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="form-mins" className="block text-sm font-medium text-slate-700">
              Estimated time (minutes)
            </label>
            <input
              id="form-mins"
              type="number"
              min={1}
              max={30}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="form-target" className="block text-sm font-medium text-slate-700">
              Target responses
            </label>
            <input
              id="form-target"
              type="number"
              min={5}
              max={10000}
              value={targetResponses}
              onChange={(e) => setTargetResponses(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Mode Specific Section */}
      {formMode === 'external' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">External form link</h3>
          <p className="text-xs text-slate-600">
            Paste your Google Forms, Microsoft Forms, or Typeform URL starting with{' '}
            <span className="font-mono">https://</span>.
          </p>
          <input
            type="url"
            value={externalUrl}
            maxLength={400}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="https://docs.google.com/forms/d/..."
            className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Questions ({questions.length}/15)
            </h3>
            <button
              type="button"
              onClick={addQuestion}
              disabled={questions.length >= 15}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add question
            </button>
          </div>

          <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl">
            {questions.map((q, idx) => (
              <div key={q.id} className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-slate-500">
                    Question {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-3">
                    <select
                      aria-label={`Question ${idx + 1} type`}
                      value={q.type}
                      onChange={(e) =>
                        updateQuestion(q.id, { type: e.target.value as QuestionType })
                      }
                      className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-700"
                    >
                      {QUESTION_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) => updateQuestion(q.id, { required: e.target.checked })}
                        className="rounded border-slate-300 text-blue-700"
                      />
                      Required
                    </label>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(q.id)}
                        aria-label={`Remove question ${idx + 1}`}
                        className="text-slate-400 hover:text-red-600 p-1 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={q.prompt}
                  maxLength={240}
                  onChange={(e) => updateQuestion(q.id, { prompt: e.target.value })}
                  placeholder="Write your question prompt..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />

                {q.type === 'single_choice' && (
                  <div className="space-y-2 pl-2">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          maxLength={120}
                          onChange={(e) => updateOption(q.id, optIdx, e.target.value)}
                          placeholder={`Choice ${optIdx + 1}`}
                          className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                        {q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOption(q.id, optIdx)}
                            aria-label="Remove choice"
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    {q.options.length < 8 && (
                      <button
                        type="button"
                        onClick={() => addOption(q.id)}
                        className="text-xs font-medium text-blue-700 hover:text-blue-800 pt-1 cursor-pointer"
                      >
                        + Add choice
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-4 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
        >
          {submitting
            ? 'Submitting...'
            : formMode === 'external'
              ? 'Submit link for review'
              : 'Publish form'}
        </button>
      </div>
    </form>
  );
}
