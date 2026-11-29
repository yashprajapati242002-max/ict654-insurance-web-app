import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

/** Likely duplicate customers inside the same group. Nothing is merged unless staff choose to. */
export default function DuplicatesPage() {
  const [pairs, setPairs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/customers/duplicates', { params: { limit: 200 } })
      .then((r) => setPairs(r.data.data))
      .catch((err) => toast.error(err.response?.data?.message || 'Could not load'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const merge = async (source, target) => {
    if (!window.confirm(`Merge "${source.name}" into "${target.name}"? Policies, claims, payments, leads and consent records move to ${target.name}.`)) return;
    try {
      const r = await api.post(`/customers/${source._id}/merge`, { into: target._id });
      toast.success(`Merged. Moved ${r.data.moved.policies} policies.`);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Merge failed'); }
  };

  return (
    <div className="space-y-5 page-enter">
      <div>
        <h1 className="font-heading font-bold text-2xl text-[#1a2d70]">🧬 Possible duplicates</h1>
        <p className="text-gray-500 text-sm mt-0.5">Customers in the same group with very similar names, for example “Nuwan G Thapa” and “Nuwan Glenn Thapa”. Check before merging.</p>
      </div>
      <div className="card p-0 overflow-x-auto">
        {loading ? <div className="p-10 text-center text-gray-400">Loading…</div> : pairs.length === 0 ? <div className="p-10 text-center text-gray-400">No likely duplicates found.</div> : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-4 py-3 text-left">Group</th><th className="px-4 py-3 text-left">Customer A</th><th className="px-4 py-3 text-left">Customer B</th><th className="px-4 py-3 text-left">Similarity</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {pairs.map((p) => (
                <tr key={`${p.a._id}-${p.b._id}`}>
                  <td className="px-4 py-3 font-mono text-xs">{p.groupCode}</td>
                  <td className="px-4 py-3"><Link className="text-[#1a2d70] font-semibold hover:underline" to={`/admin/customers/${p.a._id}`}>{p.a.name}</Link><div className="text-xs text-gray-400">{p.a.phone}</div></td>
                  <td className="px-4 py-3"><Link className="text-[#1a2d70] font-semibold hover:underline" to={`/admin/customers/${p.b._id}`}>{p.b.name}</Link><div className="text-xs text-gray-400">{p.b.phone}</div></td>
                  <td className="px-4 py-3">{Math.round(p.score * 100)}%</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                    <button onClick={() => merge(p.b, p.a)} className="text-xs border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50">Keep A</button>
                    <button onClick={() => merge(p.a, p.b)} className="text-xs border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50">Keep B</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
