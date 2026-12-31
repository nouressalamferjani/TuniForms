import React, { useState } from 'react';
import { ArrowRight, ClipboardCheck, FilePlus2, LogOut } from 'lucide-react';
import { BrandWordmark } from './BrandLogo';
import {
  FORM_REWARD_XP,
  REDEEM_CREDIT_TND,
  REDEEM_THRESHOLD_XP,
  UserRole,
  WELCOME_BONUS_XP,
  formatXp,
} from '../types';

interface RoleSelectViewProps {
  userName: string;
  userEmail: string;
  initialRole?: UserRole | null;
  saving: boolean;
  error: string | null;
  onConfirmRole: (role: UserRole) => void;
  onSignOut: () => void;
}

export function RoleSelectView({
  userName,
  userEmail,
  initialRole = null,
  saving,
  error,
  onConfirmRole,
  onSignOut,
}: RoleSelectViewProps) {
  const [selected, setSelected] = useState<UserRole>(initialRole || 'responder');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <BrandWordmark />
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-8">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-2">
              Finish setting up your account
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How will you use TuniForms?
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Signed in as <span className="font-medium text-slate-900">{userName}</span> (
              {userEmail}). Choose your role so your workspace only shows the tools you need.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSelected('responder')}
              className={`text-left p-6 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-5 ${
                selected === 'responder'
                  ? 'bg-blue-50/70 border-blue-700 ring-1 ring-blue-700'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    selected === 'responder'
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">I am a responder</h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    Answer student forms only. Collect XP points and redeem them for Tunisian mobile
                    credit.
                  </p>
                </div>
              </div>

              <p className="text-xs font-mono text-slate-500 tabular-nums pt-3 border-t border-slate-200/80">
                +{WELCOME_BONUS_XP} XP bonus · +{FORM_REWARD_XP} XP/form ·{' '}
                {formatXp(REDEEM_THRESHOLD_XP)} XP = {REDEEM_CREDIT_TND} TND
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelected('publisher')}
              className={`text-left p-6 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-5 ${
                selected === 'publisher'
                  ? 'bg-blue-50/70 border-blue-700 ring-1 ring-blue-700'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    selected === 'publisher'
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <FilePlus2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    I have a form to publish
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    Submit your survey only. Build questions or link Google Forms and view
                    collected responses.
                  </p>
                </div>
              </div>

              <p className="text-xs font-mono text-slate-500 pt-3 border-t border-slate-200/80">
                Up to 15 questions · External links · Response analytics
              </p>
            </button>
          </div>

          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-500">
              Your account view will focus strictly on{' '}
              {selected === 'responder' ? 'answering forms & XP rewards' : 'publishing forms & responses'}.
            </p>
            <button
              type="button"
              disabled={saving}
              onClick={() => onConfirmRole(selected)}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving
                ? 'Setting up workspace...'
                : selected === 'responder'
                  ? 'Continue as responder'
                  : 'Continue as publisher'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
