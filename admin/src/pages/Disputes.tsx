import { useEffect, useState, useCallback } from 'react';
import { api, formatDateTime } from '../api';
import { useSocket } from '../context/SocketContext';


// Reusable inline-image renderer with a same-page fullscreen lightbox
function EvidenceImages({ items }: { items: string[] }) {
  const [zoom, setZoom] = useState<string | null>(null);
  if (!items?.length) return null;
  return (
    <>
      <div className="flex flex-wrap gap-2 mt-1">
        {items.map((url) => (
          <img
            key={url}
            src={url}
            alt="evidence"
            onClick={() => setZoom(url)}
            className="h-12 w-12 cursor-zoom-in rounded-lg border border-slate-200 object-cover hover:ring-2 hover:ring-brand-400"
          />
        ))}
      </div>
      {zoom && (
        <div
          onClick={() => setZoom(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80"
        >
          <img src={zoom} alt="evidence full" className="max-h-[85vh] max-w-[90vw] object-contain" />
        </div>
      )}
    </>
  );
}


interface ThreadMessage {
  by?: string;
  byName?: string;
  message: string;
  evidence?: string[];
  at: string;
  role: 'party' | 'admin';
  kind?: 'EVIDENCE_REQUEST' | 'QUESTION' | 'DECISION';
}

interface TxParty {
  name?: string;
  email?: string;
  walletBalance?: number;
  user?: { _id?: string; name?: string; email?: string; walletBalance?: number } | string;
}

interface Dispute {
  _id: string;
  id: string;
  transactionRef: string;
  status: string;
  reason: string;
  description: string;
  evidence: string[];
  openedByName: string;
  createdAt: string;
  thread: ThreadMessage[];
  resolution?: { type: string; reason?: string; at?: string; amount?: number } | string;
  transaction?: {
    title: string;
    totalAmount: number;
    platformFee: number;
    currency: string;
    status: string;
    buyer?: TxParty;
    seller?: TxParty;
    buyerWalletBalance?: number;
    sellerWalletBalance?: number;
  } | null;
  court?: {
    appealedByName: string;
    message: string;
    feePerParty: number;
    feesPaid: { party: string; at: string; reference: string }[];
    escalatedAt: string;
  };
}

const KIND_LABELS: Record<string, string> = {
  EVIDENCE_REQUEST: 'Evidence Requested',
  QUESTION: 'Question',
  DECISION: 'Decision',
};

const STATUS_LABELS: Record<string, string> = {
  OPENED: 'Opened',
  EVIDENCE_COLLECTION: 'Evidence Collection',
  UNDER_REVIEW: 'Under Review',
  RESOLVED: 'Resolved',
  ONLINE_COURT: 'Online Court',
};

function resolutionLabel(r: Dispute['resolution']): string {
  if (!r) return '';
  if (typeof r === 'string') return r.replaceAll('_', ' ');
  return [r.type?.replaceAll('_', ' '), r.reason].filter(Boolean).join(' \u2014 ');
}

const STATUS_COLORS: Record<string, string> = {
  OPENED: 'bg-orange-50 text-orange-700 ring-orange-200',
  EVIDENCE_COLLECTION: 'bg-amber-50 text-amber-700 ring-amber-200',
  UNDER_REVIEW: 'bg-blue-50 text-blue-700 ring-blue-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ONLINE_COURT: 'bg-purple-50 text-purple-700 ring-purple-200',
};
export default function Disputes() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  function load() {
    api<{ disputes: Dispute[] }>('/admin/disputes')
      .then((d) => setDisputes(d.disputes))
      .catch((e) => setError(e.message));
  }

  useEffect(load, []);

  // Real-time updates via WebSocket
  const { on } = useSocket();
  const handleSocketEvent = useCallback((data: any) => {
    if (data?.transactionRef || data?.disputeId) {
      load(); // Refresh the disputes list
    }
  }, []);
  useEffect(() => {
    if (!on) return;
    on('dispute:message', handleSocketEvent);
    on('dispute:resolved', handleSocketEvent);
    return () => {
      // socket cleanup on unmount
    };
  }, [on, handleSocketEvent]);

  async function postMessage(id: string, kind: string, msg: string) {
    if (!msg.trim()) { setError('A message is required.'); return; }
    setBusy(id + ':' + kind);
    setError(''); setMessage('');
    try {
      await api(`/admin/disputes/${id}/message`, { method: 'POST', body: { kind, message: msg } });
      setMessage('Message posted successfully.');
      load();
    } catch (err: any) { setError(err.message); }
    finally { setBusy(''); }
  }

  async function resolve(id: string, resolution: string, reason: string) {
    if (!reason.trim()) { setError('A reason is required to resolve a dispute.'); return; }
    setBusy(id); setError(''); setMessage('');
    try {
      await api(`/admin/disputes/${id}/resolve`, { method: 'POST', body: { resolution, reason } });
      setMessage('Dispute resolved.');
      load();
    } catch (err: any) { setError(err.message); }
    finally { setBusy(''); }
  }

  async function collectCourtFee(disputeId: string, userId: string, name: string) {
    if (!confirm(`Collect court fee from ${name}? This will debit their wallet.`)) return;
    setBusy(disputeId + ':fee:' + userId.slice(-4)); setError(''); setMessage('');
    try {
      await api(`/admin/disputes/${disputeId}/collect-fee`, { method: 'POST', body: { userId } });
      setMessage(`Court fee collected from ${name}.`);
      load();
    } catch (err: any) { setError(err.message); }
    finally { setBusy(''); }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">Disputes</h1>
      <p className="mt-1 text-sm text-slate-500">Review evidence, request more information, and make decisions.</p>
      {message && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <div className="mt-6 space-y-4">
        {disputes.length === 0 && (
          <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">No disputes on record.</p>
        )}
        {disputes.map((d) => (
          <DisputeCard key={d._id} dispute={d} onPostMessage={postMessage} onResolve={resolve} onCollectFee={collectCourtFee} busy={busy} />
        ))}
      </div>
    </div>
  );
}
function DisputeCard({
  dispute,
  onPostMessage,
  onResolve,
  onCollectFee,
  busy,
}: {
  dispute: Dispute;
  onPostMessage: (id: string, kind: string, msg: string) => void;
  onResolve: (id: string, resolution: string, reason: string) => void;
  onCollectFee: (disputeId: string, userId: string, name: string) => void;
  busy: string;
}) {
  const [tab, setTab] = useState<'thread' | 'actions'>('thread');
  const [msg, setMsg] = useState('');
  const [kind, setKind] = useState<'EVIDENCE_REQUEST' | 'QUESTION' | 'DECISION'>('EVIDENCE_REQUEST');
  const [resolution, setResolution] = useState('RELEASE');
  const [reason, setReason] = useState('');

  const isResolved = dispute.status === 'RESOLVED';
  const inCourt = dispute.status === 'ONLINE_COURT';
  const canResolve = !isResolved && !inCourt;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-6">
        <div>
          <p className="font-mono text-xs text-slate-400">{dispute.transactionRef}</p>
          <p className="mt-1 text-base font-semibold text-navy-900">{dispute.reason}</p>
          <p className="mt-0.5 text-sm text-slate-600">{dispute.description}</p>
          <p className="mt-1 text-xs text-slate-400">Opened by {dispute.openedByName} &middot; {formatDateTime(dispute.createdAt)}</p>
          {dispute.transaction && (
            <div className="mt-2 rounded-lg bg-slate-50 p-2 text-xs">
              <span className="font-semibold text-navy-900">💰 At stake: ₦{dispute.transaction.totalAmount?.toLocaleString()}</span>
              <span className="text-slate-400"> (fee: ₦{dispute.transaction.platformFee?.toLocaleString()})</span>
              <span className="ml-2 text-slate-500">— {dispute.transaction.buyer?.name || dispute.transaction.buyer?.email || 'Buyer'} → {dispute.transaction.seller?.name || dispute.transaction.seller?.email || 'Seller'}</span>
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${STATUS_COLORS[dispute.status] || 'bg-slate-50 text-slate-600 ring-slate-200'}`}>
            {STATUS_LABELS[dispute.status] || dispute.status.replaceAll('_', ' ')}
          </span>
          {dispute.transaction && (
            <div className="rounded-lg bg-slate-50 ring-1 ring-slate-200 px-3 py-2 text-right">
              <p className="text-base font-bold text-navy-900">₦{dispute.transaction.totalAmount?.toLocaleString()}<span className="text-xs font-medium text-slate-400"> {dispute.transaction.currency || 'NGN'}</span></p>
              <p className="text-[11px] text-slate-500">Fee: ₦{dispute.transaction.platformFee?.toLocaleString()} &middot; {dispute.transaction.title}</p>
              <p className="text-[10px] text-slate-400">Buyer: {dispute.transaction.buyer?.name || dispute.transaction.buyer?.email || '—'} &middot; Seller: {dispute.transaction.seller?.name || dispute.transaction.seller?.email || '—'}</p>
              <p className="text-[10px] text-slate-500">Buyer wallet: ₦{(dispute.transaction.buyerWalletBalance ?? dispute.transaction.buyer?.walletBalance ?? 0).toLocaleString()} &middot; Seller wallet: ₦{(dispute.transaction.sellerWalletBalance ?? dispute.transaction.seller?.walletBalance ?? 0).toLocaleString()}</p>
            </div>
          )}
          {dispute.resolution && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
              {resolutionLabel(dispute.resolution)}
            </span>
          )}
        </div>
      </div>

      <div className="flex gap-1 border-b border-slate-100 px-6">
        <button onClick={() => setTab('thread')} className={`px-4 py-2.5 text-sm font-medium transition ${tab === 'thread' ? 'border-b-2 border-brand-500 text-brand-600' : 'text-slate-500 hover:text-slate-700'}`}>
          Thread ({dispute.thread?.length || 0})
        </button>
        {canResolve && (
          <button onClick={() => setTab('actions')} className={`px-4 py-2.5 text-sm font-medium transition ${tab === 'actions' ? 'border-b-2 border-brand-500 text-brand-600' : 'text-slate-500 hover:text-slate-700'}`}>
            Actions
          </button>
        )}
      </div>

      <div className="p-6">
        {tab === 'thread' && (
          <div className="space-y-3">
            {dispute.evidence && dispute.evidence.length > 0 && (
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Initial Evidence</p>
                <EvidenceImages items={dispute.evidence} />
              </div>
            )}
            {(dispute.thread || []).map((t, i) => (
              <div key={i} className={`rounded-xl p-4 ${t.role === 'admin' ? 'bg-blue-50 ring-1 ring-blue-100' : 'bg-slate-50'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-semibold ${t.role === 'admin' ? 'text-blue-700' : 'text-slate-600'}`}>
                    {t.byName || (t.role === 'admin' ? 'Otaflick Admin' : 'Party')}
                  </span>
                  {t.kind && (
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${t.kind === 'DECISION' ? 'bg-emerald-100 text-emerald-700' : t.kind === 'EVIDENCE_REQUEST' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>
                      {KIND_LABELS[t.kind]}
                    </span>
                  )}
                  <span className="text-xs text-slate-400">{formatDateTime(t.at)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800">{t.message}</p>
                {t.evidence && t.evidence.length > 0 && (
                  <EvidenceImages items={t.evidence} />
                )}
              </div>
            ))}
            {(!dispute.thread || dispute.thread.length === 0) && (
              <p className="text-center text-sm text-slate-400">No messages yet.</p>
            )}
            {inCourt && dispute.court && (
              <div className="mt-4 rounded-xl bg-purple-50 p-4 ring-1 ring-purple-200">
                <p className="text-sm font-semibold text-purple-800">⚖️ Online Court Escalation</p>
                <p className="mt-1 text-sm text-purple-700">{dispute.court.appealedByName} appealed: &ldquo;{dispute.court.message}&rdquo;</p>
                <p className="mt-1 text-xs text-purple-600">Court fee per party: ₦{dispute.court.feePerParty.toLocaleString()} &middot; Paid: {dispute.court.feesPaid?.length || 0}/2</p>
                {/* Court fee collection buttons */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {(() => {
                    const tx = dispute.transaction;
                    if (!tx) return null;
                    const buyerUser = tx.buyer?.user;
                    const buyerId = buyerUser ? (typeof buyerUser === 'string' ? buyerUser : String(buyerUser._id || '')) : '';
                    const sellerUser = tx.seller?.user;
                    const sellerId = sellerUser ? (typeof sellerUser === 'string' ? sellerUser : String(sellerUser._id || '')) : '';
                    return (
                      <>
                        {tx.buyer && buyerId && !dispute.court.feesPaid?.some(f => String(f.party) === buyerId) && (
                          <button disabled={busy === dispute._id + ':fee:buyer'} onClick={() => onCollectFee(dispute._id, buyerId, tx.buyer?.name || 'Buyer')}
                            className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-50">
                            Collect Buyer Fee (₦{dispute.court.feePerParty.toLocaleString()})
                          </button>
                        )}
                        {tx.seller && sellerId && !dispute.court.feesPaid?.some(f => String(f.party) === sellerId) && (
                          <button disabled={busy === dispute._id + ':fee:seller'} onClick={() => onCollectFee(dispute._id, sellerId, tx.seller?.name || 'Seller')}
                            className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-50">
                            Collect Seller Fee (₦{dispute.court.feePerParty.toLocaleString()})
                          </button>
                        )}
                        {dispute.court.feesPaid?.length >= 2 && (
                          <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">✓ Both fees paid — proceed to hearing</span>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        )}
        {tab === 'actions' && canResolve && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-navy-900">Post to Thread</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['EVIDENCE_REQUEST', 'QUESTION', 'DECISION'] as const).map((k) => (
                  <button key={k} onClick={() => setKind(k)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${kind === k ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300'}`}>
                    {KIND_LABELS[k]}
                  </button>
                ))}
              </div>
              <textarea className="mt-3 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-500 focus:outline-none" rows={3} placeholder={kind === 'EVIDENCE_REQUEST' ? 'Describe what additional evidence you need...' : kind === 'QUESTION' ? 'Ask a question to both parties...' : 'State your decision rationale...'} value={msg} onChange={(e) => setMsg(e.target.value)} />
              <button disabled={busy === dispute._id + ':' + kind || !msg.trim()} onClick={() => onPostMessage(dispute._id, kind, msg)} className="mt-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-400 disabled:opacity-50">Post Message</button>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-navy-900">Resolve Dispute</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {['RELEASE', 'PARTIAL_RELEASE', 'REFUND', 'REQUEST_MORE_EVIDENCE'].map((r) => (
                  <button key={r} onClick={() => setResolution(r)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${resolution === r ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300'}`}>
                    {r.replaceAll('_', ' ')}
                  </button>
                ))}
              </div>
              <textarea className="mt-3 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-500 focus:outline-none" rows={3} placeholder="Internal reason (required, audited)..." value={reason} onChange={(e) => setReason(e.target.value)} />
              <button disabled={busy === dispute._id || !reason.trim()} onClick={() => onResolve(dispute._id, resolution, reason)} className="mt-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-400 disabled:opacity-50">Resolve Dispute</button>
            </div>
          </div>
        )}
        {isResolved && dispute.resolution && (
          <div className="mt-4 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <p className="text-sm font-semibold text-emerald-800">Admin Decision</p>
            <p className="mt-1 text-sm text-emerald-700">{resolutionLabel(dispute.resolution)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
