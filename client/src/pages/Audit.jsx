import { useState } from 'react';
import { useApi } from '../lib/useApi';
import { formatDateTime } from '../lib/format';
import { Badge, Empty, ErrorBanner, Loading, PageHeader, Pagination } from '../components/ui';

export default function Audit() {
  const [filters, setFilters] = useState({ entity: '', action: '' });
  const [page, setPage] = useState(1);
  const { data, error, loading } = useApi('/audit', { ...filters, page });
  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };
  return (
    <div>
      <PageHeader title="Audit log" subtitle="Every view and change of customer data, with who did it and when (Australian Privacy Principles)." />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Record type
          <select className="input mt-1" value={filters.entity} onChange={set('entity')}>
            <option value="">All</option>{['Customer', 'Family', 'Policy', 'Renewal', 'Lead', 'User', 'Insurer', 'ImportBatch'].map((e) => <option key={e}>{e}</option>)}
          </select>
        </label>
        <label className="text-sm">Action
          <select className="input mt-1" value={filters.action} onChange={set('action')}>
            <option value="">All</option>{['view', 'create', 'update', 'delete', 'merge', 'import', 'consent', 'login', 'lockout', 'generate'].map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
      </div>
      <ErrorBanner error={error} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : data?.entries?.length ? (
          <table className="table">
            <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th><th scope="col">Record</th><th scope="col">Details</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.entries.map((e) => (
                <tr key={e._id}>
                  <td className="whitespace-nowrap">{formatDateTime(e.at)}</td><td>{e.userName || '—'}</td><td><Badge>{e.action}</Badge></td>
                  <td className="text-xs">{e.entity}<span className="block font-mono text-slate-500">{e.entityId}</span></td><td className="text-sm">{e.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No entries.</Empty>}
        {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />}
      </div>
    </div>
  );
}
