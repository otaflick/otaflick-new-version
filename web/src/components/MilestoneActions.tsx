import { useState } from 'react';
import { api, formatNaira } from '../api';

const DISPUTE_REASONS = [
  'Work incomplete', 'Does not match agreement', 'Product not received',
  'Wrong product', 'Damaged product', 'Deadline missed', 'Unauthorized change', 'Other',
];

// Per-milestone actions. All state changes go through the backend, which
// validates the current state and the user's permission for every action.
export default function MilestoneActions({ tx, milestone, amBuyer, amSeller, onChanged, onDisputeOpened }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState(null); // 'submit' | 'revision' | 'dispute' | null
  const [submission, setSubmission] = useState({ message: '', links: '' });
  const [revisionMsg, setRevisionMsg] = useState('');
  const [dispute, setDispute] = useState({ reason: '', description: '' });

  async function act(path, body) {
    setBusy(true);
    setError('');
    try {
      await api(`/transactions/${tx.ref}/${path}`, { method: 'POST', body });
      setPanel(null);
      setRevisionMsg('');
      setDispute({ reason: '', description: '' });
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const btn = 'rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50';
  const showDisputeButton = (amBuyer || amSeller) &&
    ['SUBMITTED', 'INSPECTION'].includes(milestone.status) ? true :
    (amBuyer && ['FUNDED', 'IN_PROGRESS'].includes(milestone.status));

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {amSeller && ['FUNDED', 'IN_PROGRESS'].includes(milestone.status) && (
          <button onClick={() => setPanel(panel === 'submit' ? null : 'submit')} className={`${btn} bg-navy-900 text-white hover:bg-navy-800`}>
            Submit Milestone
          </button>
        )}

        {amBuyer && ['SUBMITTED', 'INSPECTION'].includes(milestone.status) && (
          <>
            <button disabled={busy} onClick={() => act('approve', { milestoneIndex: milestone.index })}
              className={`${btn} bg-emerald-500 text-white hover:bg-emerald-400`}>
              ✓ Approve ({formatNaira(milestone.amount)})
            </button>
            <button onClick={() => setPanel(panel === 'revision' ? null : 'revision')}
              className={`${btn} border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100`}>
              Request Revision
            </button>
          </>
        )}

        {milestone.status === 'RELEASE_PENDING' && (amBuyer || amSeller) && (
          <button disabled={busy} onClick={() => act('release', { milestoneIndex: milestone.index })}
            className={`${btn} bg-brand-500 text-white hover:bg-brand-400`}>
            {busy ? 'Releasing…' : `Release ${formatNaira(milestone.amount)}`}
          </button>
        )}

        {showDisputeButton && (
          <button onClick={() => setPanel(panel === 'dispute' ? null : 'dispute')}
            className={`${btn} border border-red-200 bg-red-50 text-red-600 hover:bg-red-100`}>
            Open Dispute
          </button>
        )}
      </div>

      {/* PANELS */}

      {panel === 'submit' && (
        <div className="mt-4 rounded-xl border border-slate-200 p-4">
          <h4 className="text-sm font-semibold text-navy-900">Submit for inspection</h4>
          <textarea className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-500 focus:outline-none"
            rows={3} placeholder="Submission message — what did you deliver?"
            value={submission.message} onChange={(e) => setSubmission({ ...submission, message: e.target.value })} />
          <input className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-500 focus:outline-none"
            placeholder="Links (comma-separated)"
            value={submission.links} onChange={(e) => setSubmission({ ...submission, links: e.target.value })} />
          <button disabled={busy || !submission.message.trim()}
            onClick={() => act('submit', {
              milestoneIndex: milestone.index,
              message: submission.message,
              links: submission.links.split(',').map((s) => s.trim()).filter(Boolean),
            })}
            className={`mt-3 ${btn} bg-brand-500 text-white hover:bg-brand-400`}>
            Submit for Inspection
          </button>
        </div>
      )}

      {panel === 'revision' && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <h4 className="text-sm font-semibold text-amber-800">Request revision (no dispute opened)</h4>
          <textarea className="mt-2 w-full rounded-lg border border-amber-200 p-3 text-sm focus:border-amber-400 focus:outline-none"
            rows={2} placeholder="e.g. Please correct the mobile navigation."
            value={revisionMsg} onChange={(e) => setRevisionMsg(e.target.value)} />
          <button disabled={busy || !revisionMsg.trim()}
            onClick={() => act('revision', { milestoneIndex: milestone.index, message: revisionMsg })}
            className={`mt-3 ${btn} bg-amber-500 text-white hover:bg-amber-400`}>
            Send Revision Request
          </button>
        </div>
      )}

      {panel === 'dispute' && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-4">
          <h4 className="text-sm font-semibold text-red-700">Open a dispute</h4>
          <select className="mt-2 w-full rounded-lg border border-red-200 p-3 text-sm"
            value={dispute.reason} onChange={(e) => setDispute({ ...dispute, reason: e.target.value })}>
            <option value="">Select a reason…</option>
            {DISPUTE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <textarea className="mt-2 w-full rounded-lg border border-red-200 p-3 text-sm"
            rows={3} placeholder="Explain the issue (links included here are attached as evidence)…"
            value={dispute.description} onChange={(e) => setDispute({ ...dispute, description: e.target.value })} />
          <button disabled={busy || !dispute.reason || !dispute.description.trim()}
            onClick={async () => {
              await act('dispute', {
                milestoneIndex: milestone.index,
                reason: dispute.reason,
                description: dispute.description,
                evidence: dispute.description.match(/https?:\/\/\S+/g) || [],
              });
              onDisputeOpened?.();
            }}
            className={`mt-3 ${btn} bg-red-500 text-white hover:bg-red-400`}>
            Submit Dispute
          </button>
        </div>
      )}

      {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
