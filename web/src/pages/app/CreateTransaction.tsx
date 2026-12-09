import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../../components/AppLayout';
import { api, formatNaira } from '../../api';
import { useAuth } from '../../context/AuthContext';

const STEPS = ['Type', 'Counterparty', 'Basics', 'Amount', 'Terms', 'Milestones', 'Fees', 'Review'];
const input = 'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-brand-500 focus:outline-none';

export default function CreateTransaction() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pricing, setPricing] = useState<any>(null);
  const [form, setForm] = useState({
    type: 'service',
    creatorRole: 'seller',
    counterparty: { name: '', email: '', phone: '' },
    title: '',
    description: '',
    requirements: '',
    totalAmount: '',
    deadline: '',
    inspectionHours: 48,
    acceptanceCriteria: '',
    useMilestones: false,
    milestones: [],
  });

  const amount = Number(form.totalAmount) || 0;
  const feePercent = user?.plan === 'pro'
    ? (pricing?.proFeePercent ?? 3)
    : (pricing?.freeFeePercent ?? 5);
  const platformFee = Math.round((amount * feePercent) / 100);
  const msSum = form.milestones.reduce((a, m) => a + Number(m.amount || 0), 0);

  useEffect(() => {
    api('/settings/public').then((d: any) => setPricing(d.pricing)).catch(() => {});
  }, []);

  const canNext = () => {
    if (step === 1) return form.counterparty.email.trim().length > 3;
    if (step === 2) return form.title.trim().length > 2;
    if (step === 3) return amount > 0;
    if (step === 5 && form.useMilestones) return form.milestones.length > 0 && Math.abs(msSum - amount) < 0.01;
    return true;
  };

  function updateMilestone(i, patch) {
    setForm((f) => ({ ...f, milestones: f.milestones.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  }

  async function submit() {
    setBusy(true);
    setError('');
    try {
      const data = await api('/transactions', {
        method: 'POST',
        body: {
          type: form.type,
          creatorRole: form.creatorRole,
          title: form.title,
          description: [form.description, form.requirements].filter(Boolean).join('\n\n'),
          totalAmount: amount,
          counterparty: form.counterparty,
          inspectionHours: Number(form.inspectionHours) || 48,
          deadline: form.deadline || undefined,
          acceptanceCriteria: form.acceptanceCriteria,
          milestones: form.useMilestones
            ? form.milestones.map((m) => ({ name: m.name, amount: Number(m.amount), dueDate: m.dueDate || undefined }))
            : undefined,
        },
      });
      navigate(`/app/transactions/${data.transaction.ref}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AppLayout>
      <h1 className="text-2xl font-bold text-navy-900">Create Transaction</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {STEPS.map((s, i) => (
          <button key={s} onClick={() => i <= step && setStep(i)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              i === step ? 'bg-brand-500 text-white' : i < step ? 'bg-brand-500/10 text-brand-500' : 'bg-slate-100 text-slate-400'
            }`}>
            {i + 1}. {s}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        {step === 0 && (
          <div>
            <h2 className="text-lg font-bold text-navy-900">What are you transacting?</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {[['service', 'Service', 'Work delivered by a provider'], ['product', 'Product', 'A physical or digital item']].map(([v, title, sub]) => (
                <button key={v} onClick={() => setForm({ ...form, type: v })}
                  className={`rounded-xl border-2 p-6 text-left transition ${form.type === v ? 'border-brand-500 bg-brand-500/5' : 'border-slate-200 hover:border-slate-300'}`}>
                  <p className="font-bold text-navy-900">{title}</p>
                  <p className="mt-1 text-sm text-slate-500">{sub}</p>
                </button>
              ))}
            </div>
            <h2 className="mt-8 text-lg font-bold text-navy-900">In this transaction, you are the…</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {[['seller', 'Seller / Freelancer', 'I will deliver and receive payment'], ['buyer', 'Buyer / Client', 'I will pay for the delivery']].map(([v, title, sub]) => (
                <button key={v} onClick={() => setForm({ ...form, creatorRole: v })}
                  className={`rounded-xl border-2 p-6 text-left transition ${form.creatorRole === v ? 'border-brand-500 bg-brand-500/5' : 'border-slate-200 hover:border-slate-300'}`}>
                  <p className="font-bold text-navy-900">{title}</p>
                  <p className="mt-1 text-sm text-slate-500">{sub}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <h2 className="text-lg font-bold text-navy-900">Who are you transacting with?</h2>
            <p className="mt-1 text-sm text-slate-500">They&apos;ll receive an invitation — an Otaflick account isn&apos;t required yet.</p>
            <div className="mt-4 grid gap-4">
              <input className={input} placeholder="Their full name" value={form.counterparty.name}
                onChange={(e) => setForm({ ...form, counterparty: { ...form.counterparty, name: e.target.value } })} />
              <input className={input} type="email" placeholder="Their email address" value={form.counterparty.email}
                onChange={(e) => setForm({ ...form, counterparty: { ...form.counterparty, email: e.target.value } })} />
              <input className={input} placeholder="Their phone (optional)" value={form.counterparty.phone}
                onChange={(e) => setForm({ ...form, counterparty: { ...form.counterparty, phone: e.target.value } })} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="text-lg font-bold text-navy-900">Basic information</h2>
            <div className="mt-4 grid gap-4">
              <input className={input} placeholder="Transaction title (e.g. Website Development)" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <textarea className={`${input} min-h-28`} placeholder="Description of the product or service…"
                value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <textarea className={`${input} min-h-24`} placeholder="Requirements / deliverables…"
                value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="text-lg font-bold text-navy-900">Total amount</h2>
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 px-4">
              <span className="text-xl font-bold text-slate-400">₦</span>
              <input type="number" min={0} className="w-full bg-transparent py-3 text-lg font-bold text-navy-900 focus:outline-none"
                placeholder="0" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} />
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <h2 className="text-lg font-bold text-navy-900">Terms</h2>
            <div className="mt-4 grid gap-4">
              <label className="text-sm font-medium text-slate-600">
                Delivery deadline
                <input className={`${input} mt-1`} type="date" value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </label>
              <label className="text-sm font-medium text-slate-600">
                Inspection period (hours)
                <input className={`${input} mt-1`} type="number" min="1" value={form.inspectionHours}
                  onChange={(e) => setForm({ ...form, inspectionHours: Number(e.target.value) })} />
              </label>
              <label className="text-sm font-medium text-slate-600">
                Acceptance criteria
                <textarea className={`${input} mt-1 min-h-24`} placeholder="How will the delivery be judged as complete?"
                  value={form.acceptanceCriteria} onChange={(e) => setForm({ ...form, acceptanceCriteria: e.target.value })} />
              </label>
            </div>
          </div>
        )}

        {step === 5 && (
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">Milestones</h2>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={form.useMilestones}
                  onChange={(e) => setForm({ ...form, useMilestones: e.target.checked, milestones: e.target.checked ? [{ name: '', amount: '', dueDate: '' }] : [] })} />
                Split into milestones
              </label>
            </div>
            {!form.useMilestones ? (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                Single payment of {formatNaira(amount)} — the whole transaction is funded, delivered and released together.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {form.milestones.map((m, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-navy-900">Milestone {i + 1}</h3>
                      {form.milestones.length > 1 && (
                        <button className="text-xs text-red-500 hover:underline"
                          onClick={() => setForm({ ...form, milestones: form.milestones.filter((_, j) => j !== i) })}>
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-3">
                      <input className={input} placeholder="Name (e.g. Backend)" value={m.name} onChange={(e) => updateMilestone(i, { name: e.target.value })} />
                      <input className={input} type="number" min={0} placeholder="Amount ₦" value={m.amount} onChange={(e) => updateMilestone(i, { amount: e.target.value })} />
                      <input className={input} type="date" value={m.dueDate} onChange={(e) => updateMilestone(i, { dueDate: e.target.value })} />
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => setForm({ ...form, milestones: [...form.milestones, { name: '', amount: '', dueDate: '' }] })}
                  className="rounded-xl border border-dashed border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  + Add milestone
                </button>
                {form.milestones.length > 0 && (
                  <p className={`text-sm font-medium ${Math.abs(msSum - amount) < 0.01 ? 'text-emerald-600' : 'text-red-500'}`}>
                    Milestones total {formatNaira(msSum)} of {formatNaira(amount)} {Math.abs(msSum - amount) < 0.01 ? '✓' : '— must equal the total'}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {step === 6 && (
          <div>
            <h2 className="text-lg font-bold text-navy-900">Fees</h2>
            <dl className="mt-4 space-y-3 rounded-xl bg-slate-50 p-6 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Transaction</dt><dd className="font-semibold">{formatNaira(amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Otaflick fee ({feePercent}%)</dt><dd className="font-semibold">{formatNaira(platformFee)}</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-3"><dt className="font-semibold">Total payment</dt><dd className="font-bold text-navy-900">{formatNaira(amount + platformFee)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-slate-400">
              Payment-processing/network charges are separate and are shown at checkout by the payment provider.
            </p>
          </div>
        )}

        {step === 7 && (
          <div>
            <h2 className="text-lg font-bold text-navy-900">Transaction summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Title</dt><dd className="font-semibold">{form.title}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Type</dt><dd className="font-semibold capitalize">{form.type}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">You are</dt><dd className="font-semibold capitalize">{form.creatorRole}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Counterparty</dt><dd className="font-semibold">{form.counterparty.name} ({form.counterparty.email})</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Total</dt><dd className="font-bold text-navy-900">{formatNaira(amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Milestones</dt><dd className="font-semibold">{form.useMilestones ? form.milestones.length : 1}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Inspection</dt><dd className="font-semibold">{form.inspectionHours} hours</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Deadline</dt><dd className="font-semibold">{form.deadline || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Platform fee</dt><dd className="font-semibold">{formatNaira(platformFee)}</dd></div>
            </dl>
            <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
              On send, an invitation will be sent to {form.counterparty.email}. The transaction proceeds only after they accept.
            </p>
          </div>
        )}

        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        <div className="mt-8 flex justify-between">
          <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}
            className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-medium text-slate-600 disabled:opacity-40">
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button onClick={() => canNext() && setStep(step + 1)} disabled={!canNext()}
              className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-400 disabled:opacity-40">
              Continue
            </button>
          ) : (
            <button onClick={submit} disabled={busy}
              className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-400 disabled:opacity-40">
              {busy ? 'Sending…' : 'Send Transaction'}
            </button>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
