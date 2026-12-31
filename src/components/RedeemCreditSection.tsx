import React, { useState } from 'react';
import { CarrierEmblem } from './BrandLogo';
import {
  CARRIER_MAP,
  CARRIERS,
  CarrierId,
  FORM_REWARD_XP,
  REDEEM_CREDIT_TND,
  REDEEM_THRESHOLD_XP,
  RedemptionRequest,
  TUNISIAN_PHONE_REGEX,
  UserProfile,
  formatDateShort,
  formatPhoneTn,
  formatXp,
} from '../types';

interface RedeemCreditSectionProps {
  profile: UserProfile;
  redemptions: RedemptionRequest[];
  onRedeem: (carrier: CarrierId, phoneDigits: string) => Promise<void>;
  onGoToBrowse: () => void;
}

const STATUS_LABELS: Record<RedemptionRequest['status'], { text: string; className: string }> = {
  pending: { text: 'Pending review', className: 'text-amber-700' },
  fulfilled: { text: 'Fulfilled', className: 'text-emerald-700' },
  rejected: { text: 'Rejected (refunded)', className: 'text-red-700' },
};

export function RedeemCreditSection({
  profile,
  redemptions,
  onRedeem,
  onGoToBrowse,
}: RedeemCreditSectionProps) {
  const [carrier, setCarrier] = useState<CarrierId>('tunisie_telecom');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canRedeem = profile.xpBalance >= REDEEM_THRESHOLD_XP;
  const pct = Math.min(100, Math.round((profile.xpBalance / REDEEM_THRESHOLD_XP) * 100));
  const xpMissing = Math.max(0, REDEEM_THRESHOLD_XP - profile.xpBalance);
  const formsRemaining = Math.ceil(xpMissing / FORM_REWARD_XP);
  const activeCarrier = CARRIER_MAP[carrier];

  const handlePhoneChange = (raw: string) => {
    setPhoneDigits(raw.replace(/\D/g, '').slice(0, 8));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!canRedeem) {
      setError(`You need ${formatXp(REDEEM_THRESHOLD_XP)} XP to request a mobile recharge.`);
      return;
    }
    if (!TUNISIAN_PHONE_REGEX.test(phoneDigits)) {
      setError(
        'Enter a valid 8-digit Tunisian mobile number starting with 2, 4, 5, or 9.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onRedeem(carrier, phoneDigits);
      setPhoneDigits('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit redemption request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Redeem mobile credit</h2>
        <p className="text-sm text-slate-600 mt-1">
          Convert {formatXp(REDEEM_THRESHOLD_XP)} XP into {REDEEM_CREDIT_TND} TND solde
          téléphonique on Tunisie Telecom, Orange, or Ooredoo.
        </p>
      </div>

      {/* Balance Progress */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
          <div>
            <p className="text-xs text-slate-500 mb-1">Current spendable balance</p>
            <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {formatXp(profile.xpBalance)}{' '}
              <span className="text-base font-normal text-slate-500">
                / {formatXp(REDEEM_THRESHOLD_XP)} XP
              </span>
            </p>
          </div>
          <p className="text-sm font-medium text-slate-700 tabular-nums">
            {canRedeem
              ? 'Ready to redeem 5 TND credit'
              : `${formsRemaining} ${formsRemaining === 1 ? 'form' : 'forms'} remaining (${formatXp(xpMissing)} XP needed)`}
          </p>
        </div>

        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              canRedeem ? 'bg-emerald-600' : 'bg-blue-700'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {!canRedeem && (
          <div className="mt-4 flex items-center justify-between gap-4 text-xs text-slate-500">
            <span>{pct}% of threshold reached</span>
            <button
              type="button"
              onClick={onGoToBrowse}
              className="font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Respond to forms to earn +{FORM_REWARD_XP} XP →
            </button>
          </div>
        )}
      </div>

      {/* Redemption Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-1">
            1. Select your Tunisian SIM operator
          </h3>
          <p className="text-xs text-slate-500">Number portability is supported across all three networks.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {CARRIERS.map((item) => {
            const active = carrier === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCarrier(item.id);
                  if (error) setError(null);
                }}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  active
                    ? `${item.borderActiveClass} ${item.tintClass}`
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <CarrierEmblem carrier={item.id} size={36} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 leading-tight">{item.name}</p>
                  <p className="text-xs text-slate-500 mt-1">{item.prefixHint}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="space-y-1.5">
            <label htmlFor="tn-phone" className="block text-sm font-medium text-slate-700">
              2. Mobile phone number (+216)
            </label>
            <div className="flex rounded-lg border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
              <span className="px-3.5 py-2.5 bg-slate-50 border-r border-slate-200 font-mono text-sm text-slate-600 tabular-nums shrink-0">
                +216
              </span>
              <input
                id="tn-phone"
                type="tel"
                inputMode="numeric"
                value={formatPhoneTn(phoneDigits)}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="98 123 456"
                className="flex-1 px-3.5 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:outline-none bg-white"
              />
            </div>
            <p className="text-xs text-slate-500">
              Selected: {activeCarrier.name} · {activeCarrier.prefixHint}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between text-sm">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-slate-600">
                <span>Top-up value</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {REDEEM_CREDIT_TND} TND
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>XP deducted</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  -{formatXp(REDEEM_THRESHOLD_XP)} XP
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-200 text-slate-700">
              <span>Balance after request</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {canRedeem ? `${formatXp(profile.xpBalance - REDEEM_THRESHOLD_XP)} XP` : '—'}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          Top-up requests are queued for manual fulfillment by the platform administrator directly
          to your Tunisian mobile line. If a request is rejected, 5,000 XP is refunded to your
          balance automatically.
        </p>

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={!canRedeem || submitting}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            {submitting
              ? 'Submitting request...'
              : canRedeem
                ? `Request ${REDEEM_CREDIT_TND} TND top-up`
                : `Reach ${formatXp(REDEEM_THRESHOLD_XP)} XP to unlock`}
          </button>
        </div>
      </form>

      {/* Redemption History */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Your redemption history</h3>
        {redemptions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-slate-600">No mobile credit requests submitted yet.</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                <tr>
                  <th className="py-3 px-4">Carrier</th>
                  <th className="py-3 px-4">Phone line</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Note</th>
                  <th className="py-3 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {redemptions.map((req) => {
                  const st = STATUS_LABELS[req.status];
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {CARRIER_MAP[req.carrier].name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        +216 {formatPhoneTn(req.phoneNumber)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                        {req.creditAmountTnd} TND
                      </td>
                      <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${st.className}`}>
                        {st.text}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[200px] truncate">
                        {req.fulfillmentNote || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateShort(req.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
