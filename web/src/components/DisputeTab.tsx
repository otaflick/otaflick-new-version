import { useEffect, useState, useCallback } from 'react';
import { api, formatDateTime } from '../api';

// Reusable inline-image renderer with a same-page fullscreen lightbox
function EvidenceImages({ items, isThreadMsg = false }: { items: string[]; isThreadMsg?: boolean }) {
  const [zoom, setZoom] = useState<string | null>(null);
  if (!items?.length) return null;
  return (
    <>
      <div className={`flex flex-wrap gap-2 ${isThreadMsg ? 'mt-1' : 'mt-1'}`}>
        {items.map((url) => (
          <img
            key={url}
            src={url}
            alt="evidence"
            onClick={() => setZoom(url)}
            className="h-16 w-16 cursor-zoom-in rounded-lg border border-slate-200 object-cover hover:ring-2 hover:ring-brand-400"
          />
        ))}
      </div>
      {/* Fullscreen backdrop */}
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
import StatusBadge from './StatusBadge';
import { useSocket } from '../context/SocketContext';

interface ThreadMessage {
  by?: string;
  byName?: string;
  message: string;
  evidence?: string[];
  at: string;
  role: 'party' | 'admin';
  kind?: 'EVIDENCE_REQUEST' | 'QUESTION' | 'DECISION';
}

const KIND_LABELS: Record<string, string> = {
  EVIDENCE_REQUEST: 'Evidence Requested',
  QUESTION: 'Question',
  DECISION: 'Decision',
};
export default function DisputeTab({ tx, txRef, onChanged }) {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [response, setResponse] = useState('');
  const [appealMsg, setAppealMsg] = useState('');
  const [showAppeal, setShowAppeal] = useState('');
  const { on } = useSocket();
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  async function uploadFile() {
    if (!selectedFile) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      await api(`/transactions/${txRef}/dispute/upload`, { method: 'POST', body: fd });
      setSelectedFile(null);
      load();
      onChanged?.();
    } catch (err: any) { setError(err.message); }
    finally { setUploading(false); }
  }

  function load() {
    api(`/transactions/${txRef}/dispute`).then((d) => setDisputes(d.disputes)).catch(() => {});
  }

  useEffect(load, [txRef]);
  useEffect(() => { load(); }, [tx?.status]);

  // Real-time updates from admin
  const handleDisputeUpdate = useCallback((data: any) => {
    if (data?.transactionRef === txRef) {
      load();
      onChanged?.();
    }
  }, [txRef]);
  useEffect(() => {
    if (!on) return;
    on('dispute:message', handleDisputeUpdate);
    on('dispute:resolved', handleDisputeUpdate);
    on('payout:released', handleDisputeUpdate);
    return () => {};
  }, [on, handleDisputeUpdate]);

  const active = disputes.find((d) => d.status !== 'RESOLVED' && d.status !== 'ONLINE_COURT');
  const resolved = disputes.filter((d) => d.status === 'RESOLVED' || d.status === 'ONLINE_COURT');

  async function respond() {
    if (!response.trim()) return;
    setBusy(true);
    setError('');
    try {
      await api(`/transactions/${txRef}/dispute/respond`, { method: 'POST', body: { message: response } });
      setResponse('');
      load();
      onChanged?.();
    } catch (err: any) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function appeal(id: string) {
    if (!appealMsg.trim()) { setError('Please explain why you disagree with the decision.'); return; }
    setBusy(true);
    setError('');
    try {
      await api(`/transactions/${txRef}/dispute/appeal`, { method: 'POST', body: { message: appealMsg } });
      setAppealMsg('');
      setShowAppeal('');
      load();
      onChanged?.();
    } catch (err: any) { setError(err.message); }
    finally { setBusy(false); }
  }

  function resolutionLabel(r: any): string {
    if (!r) return '';
    if (typeof r === 'string') return r.replaceAll('_', ' ');
    return [r.type?.replaceAll('_', ' '), r.reason].filter(Boolean).join(' \u2014 ');
  }
  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {active && (
        <div className="rounded-2xl border border-orange-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-navy-900">Active dispute</h2>
            <StatusBadge status={active.status} />
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-xs font-semibold text-slate-400">OPENED BY</dt><dd>{active.openedByName} &mdash; {formatDateTime(active.createdAt)}</dd></div>
            <div><dt className="text-xs font-semibold text-slate-400">REASON</dt><dd>{active.reason}</dd></div>
                        <div><dt className="text-xs font-semibold text-slate-400">CLAIM</dt><dd className="whitespace-pre-wrap">{active.description}</dd></div>
            {active.evidence?.length > 0 && (
              <div><dt className="text-xs font-semibold text-slate-400">EVIDENCE</dt>
                <dd><EvidenceImages items={active.evidence} /></dd>
              </div>
            )}
          </dl>

          {/* Admin decision banner — show latest admin decision prominently */}
          {active.thread && active.thread.filter((t) => t.role === 'admin' && t.kind === 'DECISION').length > 0 && (() => {
            const decisions = active.thread.filter((t) => t.role === 'admin' && t.kind === 'DECISION');
            const latest = decisions[decisions.length - 1];
            return (
              <div className="mt-4 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
                <div className="flex items-center gap-2">
                  <span className="text-lg">⚖️</span>
                  <p className="text-sm font-semibold text-emerald-800">Admin Decision</p>
                  <span className="text-xs text-emerald-600">{formatDateTime(latest.at)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-emerald-700">{latest.message}</p>
              </div>
            );
          })()}

          {/* Thread: admin messages + responses */}
          {active.thread?.length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="text-xs font-semibold text-slate-400">UPDATES & RESPONSES</h3>
              {active.thread.map((t: ThreadMessage, i: number) => (
                <div key={i} className={`rounded-xl p-3 ${t.role === 'admin' ? 'bg-blue-50 ring-1 ring-blue-100' : 'bg-slate-50'}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-xs font-semibold ${t.role === 'admin' ? 'text-blue-700' : 'text-slate-500'}`}>
                      {t.byName || (t.role === 'admin' ? 'Otaflick Admin' : 'Party')}
                    </p>
                    {t.kind && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${t.kind === 'DECISION' ? 'bg-emerald-100 text-emerald-700' : t.kind === 'EVIDENCE_REQUEST' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>
                        {KIND_LABELS[t.kind]}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">{formatDateTime(t.at)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{t.message}</p>
                  {t.evidence?.length > 0 && (
                    <EvidenceImages items={t.evidence} isThreadMsg />
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <textarea className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-brand-500 focus:outline-none"
              rows={3} placeholder="Respond to the dispute (links are attached as evidence)..."
              value={response} onChange={(e) => setResponse(e.target.value)} />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button disabled={busy || !response.trim()} onClick={respond}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-50">
                Submit Response
              </button>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                  📎 Upload Evidence
                  <input type="file" accept="image/*,.pdf" className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                </label>
                {selectedFile && (
                  <span className="text-xs text-slate-500">{selectedFile.name}</span>
                )}
                {selectedFile && (
                  <button disabled={uploading} onClick={uploadFile}
                    className="rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-400 disabled:opacity-50">
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                )}
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            An Otaflick admin reviews the evidence and resolves: release, partial release, or refund.
          </p>
        </div>
      )}
      {resolved.map((d) => (
        <div key={d._id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {/* Prominent admin decision banner */}
          <div className="rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <div className="flex items-center gap-2">
              <span className="text-lg">⚖️</span>
              <h3 className="font-bold text-emerald-800">Admin Decision</h3>
            </div>
            <p className="mt-1 text-sm font-semibold text-emerald-700">{resolutionLabel(d.resolution)}</p>
            <p className="mt-1 text-xs text-emerald-600">Decided by Otaflick Admin &middot; {formatDateTime(d.resolution?.at)}</p>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <h3 className="font-semibold text-navy-900">Dispute: {d.reason}</h3>
            <StatusBadge status={d.status} />
          </div>

          {/* Transaction financials: show the money at stake */}
          {d.transaction && (
            <div className="mt-3 rounded-lg bg-slate-50 ring-1 ring-slate-200 px-3 py-2">
              <p className="text-sm font-bold text-navy-900">₦{d.transaction.totalAmount?.toLocaleString()} <span className="text-xs font-medium text-slate-400">{d.transaction.currency || 'NGN'}</span></p>
              <p className="text-[11px] text-slate-500">Fee: ₦{d.transaction.platformFee?.toLocaleString()} &middot; {d.transaction.title}</p>
            </div>
          )}

          {/* Show the full thread: admin decision + evidence requests + responses */}
          {d.thread?.length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="text-xs font-semibold text-slate-400">ADMIN DECISION & UPDATES</h3>
              {d.thread.map((t: ThreadMessage, i: number) => (
                <div key={i} className={`rounded-xl p-3 ${t.role === 'admin' ? 'bg-blue-50 ring-1 ring-blue-100' : 'bg-slate-50'}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-xs font-semibold ${t.role === 'admin' ? 'text-blue-700' : 'text-slate-500'}`}>
                      {t.byName || (t.role === 'admin' ? 'Otaflick Admin' : 'Party')}
                    </p>
                    {t.kind && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${t.kind === 'DECISION' ? 'bg-emerald-100 text-emerald-700' : t.kind === 'EVIDENCE_REQUEST' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>
                        {KIND_LABELS[t.kind]}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">{formatDateTime(t.at)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{t.message}</p>
                  {t.evidence?.length > 0 && (
                    <EvidenceImages items={t.evidence} isThreadMsg />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Show court info if escalated */}
          {d.status === 'ONLINE_COURT' && d.court && (
            <div className="mt-3 rounded-xl bg-purple-50 p-3 ring-1 ring-purple-200">
              <p className="text-sm font-semibold text-purple-800">⚖️ Online Court</p>
              <p className="mt-1 text-xs text-purple-700">
                Court fee per party: ₦{d.court.feePerParty?.toLocaleString()} &middot; Paid: {d.court.feesPaid?.length || 0}/2
              </p>
            </div>
          )}

          {/* Appeal button - only for RESOLVED disputes (not already in court) */}
          {d.status === 'RESOLVED' && (
            <div className="mt-3">
              {showAppeal === d._id ? (
                <div className="rounded-xl border border-purple-200 bg-purple-50 p-3">
                  <p className="text-xs font-semibold text-purple-800">Appeal to Online Court</p>
                  <p className="mt-1 text-xs text-purple-600">
                    If you disagree with this decision, you can escalate to the Otaflick online court.
                    Both parties must pay a court fee (a percentage of the transaction amount) before the hearing.
                    The court's binding decision will be implemented by Otaflick.
                  </p>
                  <textarea className="mt-2 w-full rounded-lg border border-slate-200 p-2 text-sm" rows={2}
                    placeholder="Explain why you disagree..." value={appealMsg} onChange={(e) => setAppealMsg(e.target.value)} />
                  <div className="mt-2 flex gap-2">
                    <button disabled={busy || !appealMsg.trim()} onClick={() => appeal(d._id)}
                      className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-50">
                      Submit Appeal
                    </button>
                    <button onClick={() => { setShowAppeal(''); setAppealMsg(''); }}
                      className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-300">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowAppeal(d._id)}
                  className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-50">
                  Disagree? Appeal to Online Court
                </button>
              )}
            </div>
          )}
        </div>
      ))}

      {!active && resolved.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500">
          No disputes on this transaction. Disputes can be opened from a milestone when something goes wrong.
        </div>
      )}
    </div>
  );
}
