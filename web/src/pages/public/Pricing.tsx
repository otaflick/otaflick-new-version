import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatNaira } from '../../api';
import PageMeta from '../../components/PageMeta';
import Reveal, { RevealGroup } from '../../components/Reveal';

export default function Pricing() {
  const [pricing, setPricing] = useState<any>(null);

  useEffect(() => {
    api('/settings/public').then((d) => setPricing(d.pricing)).catch(() => {});
  }, []);

  const free = pricing?.freeFeePercent ?? 5;
  const pro = pricing?.proFeePercent ?? 3;
  const proCap = pricing?.proFeeCap ?? 4500;
  const commission = pricing?.referralCommissionPercent ?? 40;
  const tiers = [
    { id: '1month', label: '1 Month', price: pricing?.proPrice1Month ?? 1000, note: 'Try PRO risk-free' },
    { id: '6months', label: '6 Months', price: pricing?.proPrice6Months ?? 4000, note: 'Best for occasional power users', highlight: true },
    { id: '12months', label: '12 Months', price: pricing?.proPrice12Months ?? 7000, note: 'Full year of low fees' },
  ];
  const example = 500000;
  const proFeeExample = Math.min(example * pro / 100, proCap);

  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <PageMeta
        title="Otaflick Pricing — 5% Free Plan, 3% Capped on PRO"
        description="Otaflick fees: 5% platform fee on free accounts, or 3% capped at ₦4,500 per transaction on PRO (₦1,000/month). Payment-processing charges shown at checkout."
      />
      <Reveal className="text-center">
        <h1 className="text-4xl font-extrabold text-navy-900">Pricing</h1>
        <p className="mt-3 text-slate-600">
          Simple, fair fees. {free}% on FREE accounts, just {pro}% on PRO — capped at {formatNaira(proCap)} per transaction.
        </p>
      </Reveal>

      <RevealGroup className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="spotlight rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold text-navy-900">FREE</h2>
          <p className="mt-3 text-4xl font-extrabold text-navy-900">{formatNaira(0)}<span className="text-base font-normal text-slate-500">/forever</span></p>
          <p className="mt-4 text-lg font-semibold text-brand-500">{free}% platform fee</p>
          <p className="mt-2 text-sm text-slate-600">For occasional users. Pay only when you transact.</p>
          <Link to="/register" className="mt-6 block rounded-xl border border-navy-900 py-3 text-center font-semibold text-navy-900 hover:bg-slate-50">
            Get Started
          </Link>
        </div>
        <div className="spotlight rounded-2xl border-2 border-brand-500 bg-white p-8 shadow-md">
          <h2 className="text-xl font-bold text-brand-500">PRO</h2>
          <p className="mt-3 text-4xl font-extrabold text-navy-900">{formatNaira(1000)}<span className="text-base font-normal text-slate-500">/month</span></p>
          <p className="mt-4 text-lg font-semibold text-brand-500">Just {pro}% platform fee</p>
          <p className="mt-1 text-sm text-slate-500">Capped at {formatNaira(proCap)} — never more, no matter the transaction size.</p>
          <p className="mt-2 text-sm text-slate-600">For frequent users. Low fees, referral rewards and priority support.</p>
          <Link to="/register" className="mt-6 block rounded-xl bg-brand-500 py-3 text-center font-semibold text-white hover:bg-brand-400">
            Go Pro
          </Link>
        </div>
      </RevealGroup>

      {/* PRO subscription tiers */}
      <Reveal className="mt-16 text-center">
        <h2 className="text-2xl font-bold text-navy-900">Choose your PRO plan</h2>
      </Reveal>
      <RevealGroup className="mt-8 grid gap-6 md:grid-cols-3">
        {tiers.map((t) => (
          <div
            key={t.id}
            className={`spotlight relative rounded-2xl border bg-white p-8 shadow-sm ${
              t.highlight ? 'border-2 border-brand-500' : 'border-slate-200'
            }`}
          >
            {t.highlight && (
              <span className="absolute -top-3 right-6 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white">Popular</span>
            )}
            <h3 className="font-bold text-navy-900">{t.label}</h3>
            <p className="mt-3 text-3xl font-extrabold text-navy-900">{formatNaira(t.price)}</p>
            <p className="mt-1 text-sm text-slate-500">{t.note}</p>
            <Link
              to="/register"
              className={`mt-6 block rounded-xl py-3 text-center font-semibold transition ${
                t.highlight
                  ? 'bg-brand-500 text-white hover:bg-brand-400'
                  : 'border border-navy-900 text-navy-900 hover:bg-slate-50'
              }`}
            >
              Subscribe
            </Link>
          </div>
        ))}
      </RevealGroup>

      {/* Refer & earn */}
      <Reveal delay={100} className="spotlight mx-auto mt-12 max-w-2xl rounded-2xl border border-brand-500/30 bg-brand-500/5 p-8 text-center">
        <h3 className="text-xl font-bold text-navy-900">Refer &amp; Earn {commission}%</h3>
        <p className="mt-2 text-sm text-slate-600">
          Every Otaflick user gets a personal referral code. When someone you refer
          subscribes to PRO for the first time, you earn {commission}% of their
          subscription — paid straight into your wallet.
        </p>
        <p className="mt-3 text-sm font-semibold text-navy-900">
          1-month plan → you earn {formatNaira((pricing?.proPrice1Month ?? 1000) * commission / 100)} ·
          12-month plan → you earn {formatNaira((pricing?.proPrice12Months ?? 7000) * commission / 100)}
        </p>
      </Reveal>

      <Reveal delay={150} className="card spotlight mx-auto mt-12 max-w-md p-8">
        <h3 className="font-bold text-navy-900">Example — {formatNaira(example)} transaction</h3>
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-stone-600"><span>FREE platform fee ({free}%)</span><span>{formatNaira(example * free / 100)}</span></div>
          <div className="flex justify-between text-stone-600"><span>PRO platform fee ({pro}%, capped)</span><span>{formatNaira(proFeeExample)}</span></div>
          <div className="flex justify-between border-t border-stone-200 pt-2 font-bold text-emerald-600">
            <span>PRO SAVES vs FREE</span><span>{formatNaira(example * free / 100 - proFeeExample)}</span>
          </div>
        </div>
      </Reveal>
      <p className="mt-6 text-center text-xs text-slate-400">
        Fee configuration is dynamic and may be adjusted from platform settings.
      </p>
    </div>
  );
}
