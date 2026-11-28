import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { Empty, ErrorBanner, Loading, PageHeader } from '../components/ui';

export default function Duplicates() {
  const { data, error, loading, reload } = useApi('/customers/duplicates');
  const [actionError, setActionError] = useState(null);
  const [message, setMessage] = useState('');

  async function merge(source, target) {
    setActionError(null);
    try {
      const res = await api(`/customers/${source._id}/merge`, { method: 'POST', body: { into: target._id } });
      setMessage(`Merged ${source.fullName} into ${target.fullName}: moved ${res.moved.policies} policies and ${res.moved.renewals} renewals.`);
      reload();
    } catch (err) {
      setActionError(err);
    }
  }

  return (
    <div>
      <PageHeader title="Possible duplicate customers" subtitle="Names that look almost the same inside one family. Check them, then merge: the full policy history of both is kept." />
      <ErrorBanner error={error || actionError} />
      {message && <p role="status" className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : data?.pairs?.length ? (
          <table className="table">
            <thead><tr><th scope="col">Family</th><th scope="col">Customer A</th><th scope="col">Customer B</th><th scope="col">Similarity</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.pairs.map((p) => (
                <tr key={`${p.a._id}-${p.b._id}`}>
                  <td>{p.family?.code}</td>
                  <td><Link className="text-brand-700 hover:underline" to={`/customers/${p.a._id}`}>{p.a.fullName}</Link></td>
                  <td><Link className="text-brand-700 hover:underline" to={`/customers/${p.b._id}`}>{p.b.fullName}</Link></td>
                  <td>{Math.round(p.score * 100)}%</td>
                  <td className="space-x-2 whitespace-nowrap text-right">
                    <button type="button" className="btn-secondary" onClick={() => merge(p.b, p.a)}>Keep A</button>
                    <button type="button" className="btn-secondary" onClick={() => merge(p.a, p.b)}>Keep B</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No likely duplicates found.</Empty>}
      </div>
    </div>
  );
}
