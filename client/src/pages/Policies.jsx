import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi';
import { formatAUD, formatMonth, LINE_LABELS } from '../lib/format';
import { Badge, Empty, ErrorBanner, Loading, PageHeader, Pagination } from '../components/ui';

export default function Policies() {
  const [filters, setFilters] = useState({ q: '', line: '', insurer: '', status: 'active', insurerMatch: '' });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const insurers = useApi('/insurers');
  const { data, error, loading } = useApi('/policies', { ...filters, page, limit: 25 });
  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  return (
    <div>
      <PageHeader title="Policies" subtitle="All covers held, with the insurer and product cleaned up from the register." />
      <form className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(e) => { e.preventDefault(); setPage(1); setFilters({ ...filters, q }); }}>
        <label className="text-sm lg:col-span-2">Search
          <input className="input mt-1" placeholder="Customer name or number plate" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => setFilters({ ...filters, q })} />
        </label>
        <label className="text-sm">Line
          <select className="input mt-1" value={filters.line} onChange={set('line')}>
            <option value="">All lines</option>
            {Object.entries(LINE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-sm">Insurer
          <select className="input mt-1" value={filters.insurer} onChange={set('insurer')}>
            <option value="">All insurers</option>
            {(insurers.data?.insurers || []).map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Data check
          <select className="input mt-1" value={filters.insurerMatch} onChange={set('insurerMatch')}>
            <option value="">All</option><option value="fuzzy">Insurer matched from a misspelling</option><option value="unmapped">Insurer not recognised</option><option value="blank">No insurer</option>
          </select>
        </label>
      </form>
      <ErrorBanner error={error} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : data?.policies?.length ? (
          <table className="table">
            <thead><tr><th scope="col">Customer</th><th scope="col">Product</th><th scope="col">Insurer</th><th scope="col">Premium</th><th scope="col">Renews</th><th scope="col">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.policies.map((p) => (
                <tr key={p._id}>
                  <td><Link to={`/customers/${p.customer?._id}`} className="font-medium text-brand-700 hover:underline">{p.customer?.fullName}</Link><p className="text-xs text-slate-500">{p.family?.code}</p></td>
                  <td>{p.product?.name || <span className="text-amber-700">{p.productRaw || '—'}</span>}{p.tier && <span className="block text-xs text-slate-500">{p.tier}</span>}{p.vehicle && <span className="block font-mono text-xs">{p.vehicle}</span>}</td>
                  <td>
                    {p.insurer?.name || <span className="text-amber-700">{p.insurerRaw || '—'}</span>}
                    {p.insurerMatch === 'fuzzy' && <span className="block text-xs text-slate-500" title="Matched from a misspelling">from “{p.insurerRaw}”</span>}
                  </td>
                  <td className="whitespace-nowrap">{formatAUD(p.premium)}</td>
                  <td className="whitespace-nowrap">{formatMonth(p.lastRenewalMonth)}</td>
                  <td><Badge colour={p.status === 'active' ? 'green' : 'slate'}>{p.status}</Badge>{p.flags?.map((f) => <span key={f} className="ml-1"><Badge colour="amber">{f}</Badge></span>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No policies match.</Empty>}
        {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />}
      </div>
    </div>
  );
}
