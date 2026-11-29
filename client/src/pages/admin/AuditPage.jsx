import React, { useEffect, useState } from 'react';
import api from '../../utils/api';

const fmt = (d) => new Date(d).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'medium', timeStyle: 'short' });

/** Who viewed or changed customer data, and when (Privacy Act: APP 11 security of personal information). */
export default function AuditPage() {
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const LIMIT = 50;

  useEffect(() => {
    const params = { page, limit: LIMIT };
    if (action) params.action = action;
    api.get('/audit', { params }).then((r) => { setEntries(r.data.entries); setTotal(r.data.total); }).catch(() => {});
  }, [page, action]);

  const pages = Math.max(1, Math.ceil(total / LIMIT));
  return (
    <div className="space-y-5 page-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[#1a2d70]">🔍 Audit log</h1>
          <p className="text-gray-500 text-sm mt-0.5">Every login, view and change of customer data. Entries cannot be edited.</p>
        </div>
        <select className="input-field py-2 w-48" value={action} onChange={(e) => { setPage(1); setAction(e.target.value); }} aria-label="Filter by action">
          <option value="">All actions</option>
          {['login', 'lockout', 'view', 'create', 'update', 'delete', 'merge', 'import', 'consent', 'renew', 'remind', 'upload', 'generate'].map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-4 py-3 text-left">When</th><th className="px-4 py-3 text-left">Who</th><th className="px-4 py-3 text-left">Action</th><th className="px-4 py-3 text-left">Record</th><th className="px-4 py-3 text-left">Details</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {entries.map((e) => (
              <tr key={e._id}>
                <td className="px-4 py-2 whitespace-nowrap text-gray-500">{fmt(e.at)}</td>
                <td className="px-4 py-2">{e.userName || '—'}</td>
                <td className="px-4 py-2"><span className="text-xs font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{e.action}</span></td>
                <td className="px-4 py-2 text-gray-500">{e.entity}</td>
                <td className="px-4 py-2 text-gray-600">{e.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t text-sm text-gray-500">
          <span>{total} entries</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 rounded-lg border disabled:opacity-40">Previous</button>
            <span className="px-2 py-1">Page {page} of {pages}</span>
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1 rounded-lg border disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
