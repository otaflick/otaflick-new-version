import { useEffect, useRef, useState } from 'react';
import { api, formatDateTime } from '../api';
import { useAuth } from '../context/AuthContext';

export default function MessagesTab({ txRef }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const endRef = useRef(null);

  function load() {
    api(`/transactions/${txRef}/messages`)
      .then((d) => setMessages(d.messages || []))
      .catch((e) => setError(e.message));
  }

  useEffect(load, [txRef]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function send(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await api(`/transactions/${txRef}/messages`, { method: 'POST', body: { body: body.trim() } });
      setBody('');
      setSuccess('Message sent');
      load();
      setTimeout(() => setSuccess(''), 2000);
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-navy-900">Messages</h3>
        <span className="text-xs text-slate-400">{messages.length} message{messages.length !== 1 ? 's' : ''}</span>
      </div>
      <p className="mt-1 text-xs text-slate-400">Messages are tied to this transaction and can form part of the dispute evidence.</p>

      <div className="mt-4 max-h-96 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3">
        {messages.map((m) => {
          const mine = String(m.sender) === String(user?.id);
          return (
            <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${mine ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}>
                {!mine && <p className="text-xs font-semibold opacity-70">{m.senderName || 'Unknown'}</p>}
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? 'text-white/60' : 'text-slate-400'}`}>{formatDateTime(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && <p className="py-8 text-center text-sm text-slate-400">No messages yet. Start the conversation below.</p>}
        <div ref={endRef} />
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      {success && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-600">{success}</p>}

      <form onSubmit={send} className="mt-4 flex gap-2">
        <input
          className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          placeholder="Write a message…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={busy}
        />
        <button
          type="submit"
          disabled={busy || !body.trim()}
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
        >
          {busy ? 'Sending…' : 'Send'}
        </button>
      </form>
    </div>
  );
}
