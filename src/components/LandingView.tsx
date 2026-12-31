import React from 'react';
import { ArrowRight, Clock, ExternalLink, FileText, Users } from 'lucide-react';
import { BrandWordmark, CarrierEmblem, EditorialImage } from './BrandLogo';
import {
  CARRIERS,
  FORM_REWARD_XP,
  REDEEM_CREDIT_TND,
  REDEEM_THRESHOLD_XP,
  StudentForm,
  UserRole,
  WELCOME_BONUS_XP,
  formatXp,
} from '../types';

interface LandingViewProps {
  openForms: StudentForm[];
  formsLoading: boolean;
  authBusy: boolean;
  authError: string | null;
  onSignIn: (preferredRole?: UserRole) => void;
  onShowQr: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_campus_students_1798704303131.jpg';
const SUBMIT_IMAGE = '/src/assets/images/submit_form_editorial_1798704305160.jpg';
const REWARDS_IMAGE = '/src/assets/images/carrier_rewards_banner_1798704305547.jpg';

export function LandingView({
  openForms,
  formsLoading,
  authBusy,
  authError,
  onSignIn,
  onShowQr,
}: LandingViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <BrandWordmark />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#how-it-works"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#forms"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Live Forms
            </a>
            <a
              href="#submit"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Submit Form
            </a>
            <a
              href="#rewards"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Rewards
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onSignIn()}
            disabled={authBusy}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authBusy ? 'Signing in...' : 'Sign In'}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Split-column Hero */}
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-10 lg:pt-16 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-700 mb-4">
                Tunisian student survey exchange
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.08] mb-5 max-w-xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Answer student forms, earn mobile credit.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-lg mb-8">
                Students publish research surveys for classmates to answer. Join with Google to
                receive a {formatXp(WELCOME_BONUS_XP)} XP welcome bonus, earn{' '}
                {formatXp(FORM_REWARD_XP)} XP per completed form, and convert{' '}
                {formatXp(REDEEM_THRESHOLD_XP)} XP into {REDEEM_CREDIT_TND} TND mobile balance on
                Tunisie Telecom, Orange, or Ooredoo.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onSignIn('responder')}
                  disabled={authBusy}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {authBusy ? 'Connecting...' : 'Join as responder'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSignIn('publisher')}
                  disabled={authBusy}
                  className="px-4 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Publish a form
                </button>
              </div>

              {authError && (
                <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 max-w-lg">
                  {authError}
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[400px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <EditorialImage
                  src={HERO_IMAGE}
                  alt="Tunisian university students collaborating on laptops in a sunlit library"
                  fallbackTitle="Tunisian student research community"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column KPI strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-slate-200 bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                +{formatXp(WELCOME_BONUS_XP)} XP
              </p>
              <p className="text-sm text-slate-600 mt-1">Welcome bonus on first login</p>
            </div>
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                +{formatXp(FORM_REWARD_XP)} XP
              </p>
              <p className="text-sm text-slate-600 mt-1">Reward per submitted form</p>
            </div>
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatXp(REDEEM_THRESHOLD_XP)} XP
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Converts to {REDEEM_CREDIT_TND} DT solde téléphonique
              </p>
            </div>
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                3 Carriers
              </p>
              <p className="text-sm text-slate-600 mt-1">Tunisie Telecom, Orange, Ooredoo</p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
              How the points exchange works
            </h2>
            <p className="text-base text-slate-600 mt-3 leading-relaxed">
              Every response is logged once per form and user so researchers get honest data and
              responders build reliable mobile top-up credit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-t border-slate-300 pt-6">
              <p className="font-mono text-xs font-medium text-blue-700 mb-3">01</p>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Sign in for {WELCOME_BONUS_XP} XP
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Create your account in one click with Google. Your starting balance of{' '}
                {WELCOME_BONUS_XP} XP is credited immediately and recorded in your personal ledger.
              </p>
            </div>
            <div className="border-t border-slate-300 pt-6">
              <p className="font-mono text-xs font-medium text-blue-700 mb-3">02</p>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Respond to student forms
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Complete quick academic, technology, and campus polls submitted by Tunisian
                students. Each submitted form adds {FORM_REWARD_XP} XP right away.
              </p>
            </div>
            <div className="border-t border-slate-300 pt-6">
              <p className="font-mono text-xs font-medium text-blue-700 mb-3">03</p>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Redeem mobile credit
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Once you reach {formatXp(REDEEM_THRESHOLD_XP)} XP (47 forms after your bonus),
                request {REDEEM_CREDIT_TND} TND top-up credit for your Tunisie Telecom, Orange, or
                Ooredoo line.
              </p>
            </div>
          </div>
        </section>

        {/* Live Open Forms Preview */}
        <section id="forms" className="bg-white border-t border-b border-slate-200 py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
                  Open student surveys
                </h2>
                <p className="text-sm text-slate-600 mt-2">
                  Sign in to submit answers and earn +{FORM_REWARD_XP} XP for each unique form.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSignIn('responder')}
                className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                Sign in to respond →
              </button>
            </div>

            {formsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-44 rounded-xl border border-slate-200 bg-slate-50 animate-pulse p-6"
                  />
                ))}
              </div>
            ) : openForms.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-10 text-center">
                <FileText className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-slate-900">
                  No open forms published yet
                </h3>
                <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  Sign in to claim your {WELCOME_BONUS_XP} XP welcome bonus and be the first student
                  to publish a survey on TuniForms.
                </p>
                <button
                  type="button"
                  onClick={() => onSignIn('publisher')}
                  className="mt-5 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  Sign in to publish
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {openForms.slice(0, 6).map((form) => (
                  <article
                    key={form.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                        <span>{form.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{form.institution}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 leading-snug mb-2">
                        {form.title}
                      </h3>
                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {form.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {form.estimatedMinutes} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {form.responseCount}/{form.targetResponses}
                        </span>
                        {form.formMode === 'external' && (
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </div>
                      <span className="font-mono font-semibold text-blue-700 tabular-nums">
                        +{form.rewardXp} XP
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Submit a Form editorial split */}
        <section id="submit" className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <EditorialImage
                  src={SUBMIT_IMAGE}
                  alt="Laptop, notebook, fountain pen and espresso cup on a stone student desk"
                  fallbackTitle="Publish native or external student surveys"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-700 mb-3">For student researchers</p>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 mb-4">
                Collect real thesis responses faster
              </h2>
              <p className="text-base text-slate-600 leading-relaxed mb-6">
                Build a quick multi-question survey directly inside TuniForms with single choice,
                rating scales, and open text — or attach your existing Google Forms or Microsoft
                Forms link. View aggregated answers directly in your dashboard.
              </p>
              <div className="space-y-2.5 text-sm text-slate-700 mb-8">
                <p>Built-in question builder (up to 15 questions per form)</p>
                <p>One submission per unique responder account</p>
                <p>Live response counts and answer breakdown view</p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onSignIn('publisher')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Publish a student form
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Rewards & Tunisian Carriers */}
        <section id="rewards" className="bg-white border-t border-slate-200 py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-12">
              <div className="lg:col-span-6">
                <p className="text-sm font-medium text-blue-700 mb-3">Solde téléphonique</p>
                <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 mb-4">
                  Convert {formatXp(REDEEM_THRESHOLD_XP)} XP into Tunisian mobile credit
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  Every {formatXp(REDEEM_THRESHOLD_XP)} XP unlocks a {REDEEM_CREDIT_TND} TND mobile
                  recharge request sent directly to your 8-digit Tunisian number (+216). Requests
                  are reviewed and fulfilled manually by the platform administrator with full status
                  tracking inside your account.
                </p>
              </div>
              <div className="lg:col-span-6">
                <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <EditorialImage
                    src={REWARDS_IMAGE}
                    alt="Minimalist matte smartphone resting on pale architectural concrete"
                    fallbackTitle="Tunisie Telecom, Orange and Ooredoo mobile credit"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {CARRIERS.map((carrier) => (
                <div
                  key={carrier.id}
                  className="border border-slate-200 rounded-xl p-6 bg-slate-50 flex items-start gap-4"
                >
                  <CarrierEmblem carrier={carrier.id} size={44} />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{carrier.name}</h3>
                    <p className="text-sm text-slate-600 mt-1">{carrier.tagline}</p>
                    <p className="text-xs font-mono text-slate-500 mt-2 tabular-nums">
                      {formatXp(REDEEM_THRESHOLD_XP)} XP = {REDEEM_CREDIT_TND} TND
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-800">TuniForms</span>
            <span aria-hidden="true">·</span>
            <span>Built for university students across Tunisia</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              How It Works
            </a>
            <a href="#forms" className="hover:text-slate-900 transition-colors">
              Live Forms
            </a>
            <a href="#rewards" className="hover:text-slate-900 transition-colors">
              Rewards
            </a>
            <button
              type="button"
              onClick={onShowQr}
              className="font-medium text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
            >
              QR Code
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
