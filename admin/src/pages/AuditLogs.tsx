import { useEffect, useState } from 'react';
import { api, formatDateTime } from '../api';

interface AuditLog {
  _id: string;
  action: string;
  actor: string;
  target?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ logs: AuditLog[] }>('/admin/audit-logs')
      .then((d) => setLogs(d.logs))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">Audit Logs</h1>
      <p className="mt-1 text-sm text-slate-500">
        Immutable record of all administrative actions.
      </p>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  No audit logs found.
                </td>
              </tr>
            )}
            {logs.map((log) => (
              <tr key={log._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(log.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-navy-900/5 px-2.5 py-1 text-xs font-medium text-navy-900">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{log.actor}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{log.target || '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-400">
                  {log.metadata ? JSON.stringify(log.metadata).slice(0, 80) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
