import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import { api, formatNaira } from '../../api';
import { useAuth } from '../../context/AuthContext';
import MilestonesTab from '../../components/MilestonesTab';
import MessagesTab from '../../components/MessagesTab';
import ActivityTab from '../../components/ActivityTab';
import DisputeTab from '../../components/DisputeTab';
import { OverviewPanel, AgreementPanel } from '../../components/TransactionPanels';

const TABS = ['Overview', 'Agreement', 'Milestones', 'Messages', 'Activity', 'Dispute'];

export default function TransactionDetail() {
  const { ref } = useParams();
  const { user } = useAuth();
  const [tx, setTx] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Overview');

  function load() {
    api(`/transactions/${ref}`).then((d) => setTx(d.transaction)).catch((e) => setError(e.message));
  }
  useEffect(load, [ref]);

  // Auto-switch to Dispute tab when transaction is disputed
  useEffect(() => {
    if (tx && ['DISPUTED', 'RESOLVED'].includes(tx.status) && tab === 'Overview') {
      setTab('Dispute');
    }
  }, [tx?.status]);

  // When a dispute is opened from milestones, switch to Dispute tab
  function handleDisputeOpened() {
    load();
    setTab('Dispute');
  }

  if (error) {
    const notFound = /not found|404/i.test(error);
    return (
      <AppLayout>
        <div className={`rounded-2xl p-8 text-center ${notFound ? 'bg-slate-50 border border-dashed border-slate-300' : 'bg-red-50 text-red-600'}`}>
          {notFound ? (
            <>
              <h2 className="text-xl font-bold text-navy-900">Transaction not found</h2>
              <p className="mt-2 text-slate-500">This transaction doesn&apos;t exist or you don&apos;t have access to it.</p>
              <Link to="/app/transactions" className="mt-4 inline-block text-sm font-semibold text-brand-500 hover:underline">View all transactions</Link>
            </>
          ) : (
            <p>{error}</p>
          )}
        </div>
      </AppLayout>
    );
  }
  if (!tx) return <AppLayout><p className="text-slate-400">Loading…</p></AppLayout>;

  const myParty = tx.parties?.find((p) => p.user && String(p.user._id || p.user) === String(user?.id));
  const amBuyer = myParty?.role === 'buyer';
  const amSeller = myParty?.role === 'seller';
  const counterparty = tx.parties?.find((p) => p !== myParty);

  return (
    <AppLayout>
      <Link to="/app/transactions" className="text-sm text-slate-500 hover:text-brand-500">← All transactions</Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-navy-900">{tx.title}</h1>
            <StatusBadge status={tx.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {tx.ref} · {tx.type === 'service' ? 'Service' : 'Product'} ·
            You are the <strong>{amBuyer ? 'Buyer/Client' : amSeller ? 'Seller/Provider' : 'observer'}</strong>
          </p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold text-navy-900">{formatNaira(tx.totalAmount)}</p>
          <p className="text-xs text-slate-400">Platform fee: {formatNaira(tx.platformFee)} ({tx.platformFeePercent}%)</p>
        </div>
      </div>

      {tx.status === 'INVITED' && (
        <div className="mt-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
          Waiting for {counterparty?.name || counterparty?.email} to accept. Share the invitation link:{' '}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">{window.location.origin}/invite/{tx.ref}</code>
        </div>
      )}
      {tx.status === 'AWAITING_FUNDING' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
          <span>{amBuyer ? 'This transaction is awaiting your funding.' : 'Waiting for the buyer to fund the transaction.'}</span>
          {amBuyer && <FundButton txRef={ref} />}
        </div>
      )}

      <div className="mt-6 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}>
            {t}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'Overview' && <OverviewPanel tx={tx} amBuyer={amBuyer} />}
        {tab === 'Agreement' && <AgreementPanel tx={tx} />}
        {tab === 'Milestones' && <MilestonesTab tx={tx} amBuyer={amBuyer} amSeller={amSeller} onChanged={load} onDisputeOpened={handleDisputeOpened} />}
        {tab === 'Messages' && <MessagesTab txRef={ref} />}
        {tab === 'Activity' && <ActivityTab txRef={ref} />}
        {tab === 'Dispute' && <DisputeTab tx={tx} txRef={ref} onChanged={load} />}
      </div>
    </AppLayout>
  );
}

function FundButton({ txRef }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function fund() {
    setBusy(true);
    setError('');
    try {
      const d = await api(`/transactions/${txRef}/fund`, { method: 'POST' });
      window.location.href = d.checkoutUrl;
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div>
      <button onClick={fund} disabled={busy}
        className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50">
        {busy ? 'Opening Paystack…' : 'Fund Transaction'}
      </button>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
