import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const LINE_LABELS = { HEALTH: 'Health', MOTOR: 'Motor', LIFE_PA: 'Life & PA', SME: 'Business', HOME: 'Home' };

/** Insurers we place business with, and the spellings the importer accepts for each. */
export default function InsurersPage() {
  const [insurers, setInsurers] = useState([]);
  const [alias, setAlias] = useState({});

  const load = () => api.get('/insurers').then((r) => setInsurers(r.data.insurers)).catch(() => toast.error('Could not load insurers'));
  useEffect(() => { load(); }, []);

  const addAlias = async (ins) => {
    const value = (alias[ins._id] || '').trim();
    if (!value) return;
    try {
      await api.post(`/insurers/${ins._id}/aliases`, { alias: value });
      setAlias({ ...alias, [ins._id]: '' });
      toast.success('Spelling added. Import again to apply it.');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not add'); }
  };

  return (
    <div className="space-y-5 page-enter">
      <div>
        <h1 className="font-heading font-bold text-2xl text-[#1a2d70]">🏛️ Insurers</h1>
        <p className="text-gray-500 text-sm mt-0.5">The Australian insurers on PolicyNest. The import matches misspelt names to these; add a spelling here when it cannot.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {insurers.map((ins) => (
          <div key={ins._id} className="card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-heading font-bold text-[#1a2d70]">{ins.name}</h2>
                <p className="text-xs text-gray-400">{ins.legalName}</p>
              </div>
              <div className="flex flex-wrap gap-1 justify-end">{ins.lines.map((l) => <span key={l} className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{LINE_LABELS[l] || l}</span>)}</div>
            </div>
            <p className="text-xs text-gray-500 mt-3"><strong>{ins.aliases.length}</strong> known spellings</p>
            <div className="flex gap-2 mt-2">
              <input className="input-field py-1.5 text-xs" placeholder="Add a spelling" value={alias[ins._id] || ''} onChange={(e) => setAlias({ ...alias, [ins._id]: e.target.value })} />
              <button onClick={() => addAlias(ins)} className="text-xs font-bold bg-[#1a2d70] text-white px-3 rounded-lg">Add</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
