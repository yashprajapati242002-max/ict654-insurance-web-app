import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { daysUntil, formatAUD, formatMonth, formatPhone, LINE_LABELS } from '../lib/format';
import { Badge, Empty, ErrorBanner, Loading, PageHeader, Pagination } from '../components/ui';
import RenewalActions, { STATUS_COLOURS, STATUS_LABELS } from '../components/RenewalActions';

function DueBadge({ date }) {
  const days = daysUntil(date);
  if (days === null) return null;
  if (days < 0) return <Badge colour="red">Overdue {Math.abs(days)}d</Badge>;
  if (days <= 7) return <Badge colour="red">{days}d</Badge>;
  if (days <= 30) return <Badge colour="amber">{days}d</Badge>;
  return <Badge colour="slate">{days}d</Badge>;
}

export default function Renewals() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ status: 'open', mine: '', withinDays: params.get('withinDays') || '', line: '', assignedTo: params.get('assignedTo') || '' });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const { data, error, loading, reload } = useApi('/renewals', { ...filters, page, limit: 25 });
  const reminders = useApi('/renewals/reminders', { mine: 'true', limit: 8 });
  const team = useApi('/users');
  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  async function tick(r) {
    await api(`/renewals/${r._id}/reminders/${r.reminder.stage}`, { method: 'POST' });
    reminders.reload();
    reload();
  }

  return (
    <div>
      <PageHeader title="Renewals" subtitle="Every renewal has an owner and a status, so nothing depends on one person's spreadsheet." />

      <section className="card mb-6 p-5" aria-labelledby="rem-h">
        <h2 id="rem-h" className="mb-3 font-semibold">My reminders</h2>
        {reminders.loading && !reminders.data ? <Loading /> : reminders.data?.reminders?.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {reminders.data.reminders.map((r) => (
              <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <Badge colour={r.reminder.stage === 'overdue' ? 'red' : 'amber'}>{r.reminder.stage === 'overdue' ? 'Overdue' : `${r.reminder.stage}-day reminder`}</Badge>{' '}
                  <Link to={`/customers/${r.customer?._id}`} className="font-medium text-brand-700 hover:underline">{r.customer?.fullName}</Link>{' '}
                  · {r.policy?.product?.name} · {formatMonth(r.dueDate)}
                </span>
                <span className="flex gap-2">
                  <button type="button" className="btn-secondary" onClick={() => setEditing(r)}>Update</button>
                  {r.reminder.stage !== 'overdue' && <button type="button" className="btn-secondary" onClick={() => tick(r)}>Done</button>}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No reminders due. Nice work.</p>}
        {reminders.data?.total > 8 && <p className="mt-2 text-xs text-slate-500">Showing 8 of {reminders.data.total}.</p>}
      </section>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-sm">Status
          <select className="input mt-1" value={filters.status} onChange={set('status')}>
            <option value="open">Open (not yet renewed)</option>
            <option value="">All</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-sm">Due within
          <select className="input mt-1" value={filters.withinDays} onChange={set('withinDays')}>
            <option value="">Any time</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option><option value="60">60 days</option>
          </select>
        </label>
        <label className="text-sm">Line
          <select className="input mt-1" value={filters.line} onChange={set('line')}>
            <option value="">All lines</option>
            {Object.entries(LINE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-sm">Assigned to
          <select className="input mt-1" value={filters.assignedTo} onChange={set('assignedTo')}>
            <option value="">Anyone</option><option value="none">Nobody (unassigned)</option>
            {(team.data?.users || []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
        <label className="flex items-end gap-2 text-sm">
          <input type="checkbox" checked={filters.mine === 'true'} onChange={(e) => { setPage(1); setFilters({ ...filters, mine: e.target.checked ? 'true' : '' }); }} /> Only mine
        </label>
      </div>

      <ErrorBanner error={error} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : data?.renewals?.length ? (
          <table className="table">
            <thead><tr><th scope="col">Due</th><th scope="col">Customer</th><th scope="col">Product</th><th scope="col">Insurer</th><th scope="col">Premium</th><th scope="col">Owner</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.renewals.map((r) => {
                const phone = r.customer?.phones?.find((p) => p.valid);
                return (
                  <tr key={r._id}>
                    <td className="whitespace-nowrap">{formatMonth(r.dueDate)} <DueBadge date={r.dueDate} /></td>
                    <td>
                      <Link to={`/customers/${r.customer?._id}`} className="font-medium text-brand-700 hover:underline">{r.customer?.fullName}</Link>
                      <p className="text-xs text-slate-500">{r.family?.code}{phone ? ` · ${formatPhone(phone.e164)}` : ''}</p>
                    </td>
                    <td>{r.policy?.product?.name || r.policy?.productRaw}{r.policy?.vehicle ? <span className="block text-xs text-slate-500">{r.policy.vehicle}</span> : null}</td>
                    <td>{r.policy?.insurer?.name || <span className="text-amber-700">{r.policy?.insurerRaw || '—'}</span>}</td>
                    <td className="whitespace-nowrap">{formatAUD(r.premium)}</td>
                    <td>{r.assignedTo?.name || r.assignedToName || <span className="text-slate-400">Unassigned</span>}</td>
                    <td><Badge colour={STATUS_COLOURS[r.status]}>{STATUS_LABELS[r.status]}</Badge>{r.flags?.map((f) => <span key={f} className="ml-1"><Badge colour="amber">{f}</Badge></span>)}</td>
                    <td className="text-right"><button type="button" className="btn-secondary" onClick={() => setEditing(r)}>Update</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>No renewals match these filters.</Empty>}
        {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />}
      </div>
      {editing && <RenewalActions renewal={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); reminders.reload(); }} />}
    </div>
  );
}
