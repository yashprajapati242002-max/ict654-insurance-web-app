import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { formatCurrency, formatDate } from '../../utils/helpers';

const BASE = import.meta.env.VITE_API_URL || '';
const LEVEL = { error: 'bg-red-100 text-red-700', warning: 'bg-amber-100 text-amber-700', info: 'bg-gray-100 text-gray-600' };

function Stat({ label, value, sub }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="font-heading font-bold text-2xl text-[#1a2d70] mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

/** Upload the Excel renewal register: preview what will be imported and every problem found, then import. */
export default function ImportPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('');
  const [history, setHistory] = useState([]);

  const loadHistory = () => api.get('/imports').then((r) => setHistory(r.data.batches || [])).catch(() => {});
  useEffect(() => { loadHistory(); }, []);

  const send = (path) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(path, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  };

  const runPreview = async () => {
    setBusy('preview'); setResult(null);
    try { setPreview((await send('/imports/preview')).data); } catch (err) { toast.error(err.response?.data?.message || 'Could not read the file'); } finally { setBusy(''); }
  };

  const runImport = async () => {
    setBusy('import');
    try {
      const r = (await send('/imports')).data;
      setResult(r);
      setPreview(null);
      loadHistory();
      toast.success('Import finished');
      api.post('/leads/generate').catch(() => {});
    } catch (err) { toast.error(err.response?.data?.message || 'Import failed'); } finally { setBusy(''); }
  };

  const s = preview?.summary;
  return (
    <div className="space-y-5 page-enter">
      <div>
        <h1 className="font-heading font-bold text-2xl text-[#1a2d70]">📥 Excel Import</h1>
        <p className="text-gray-500 text-sm mt-0.5">Reads every sheet by its column headings. Preview first: nothing is saved until you press Import.</p>
      </div>

      <div className="card space-y-4">
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
          Development and demos use the <strong>fake Australian dataset only</strong>. Never upload the client's original spreadsheet to a shared or hosted copy of PolicyNest.
        </div>
        <label className="label" htmlFor="xlsx">Workbook (.xlsx, up to 10 MB)</label>
        <input id="xlsx" type="file" accept=".xlsx" className="block text-sm" onChange={(e) => { setFile(e.target.files[0] || null); setPreview(null); setResult(null); }} />
        <div className="flex gap-3">
          <button className="btn-outline py-2 text-sm" disabled={!file || busy} onClick={runPreview}>{busy === 'preview' ? 'Reading…' : '🔍 Preview'}</button>
          <button className="btn-primary py-2 text-sm" disabled={!preview || busy} onClick={runImport}>{busy === 'import' ? 'Importing…' : '⬆ Import'}</button>
        </div>
      </div>

      {result && (
        <div role="status" className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-800">
          Imported {result.summary.policies} policies for {result.summary.customers} customers in {result.summary.families} groups
          ({result.summary.created?.policies ?? 0} new, {result.summary.created?.updatedPolicies ?? 0} updated). {result.issueCount} notes in the error report below.
        </div>
      )}

      {s && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Rows read" value={s.rowsRead.toLocaleString()} sub={`${s.duplicateRowsMerged} repeated on department sheets, merged`} />
            <Stat label="Policies" value={s.policies.toLocaleString()} sub={`${s.customers} customers · ${s.families} groups`} />
            <Stat label="Insurer names" value={`${s.insurer.exact + s.insurer.fuzzy} matched`} sub={`${s.insurer.fuzzy} misspellings fixed · ${s.insurer.unmapped} unknown · ${s.insurer.blank} blank`} />
            <Stat label="Phone numbers" value={`${s.phones.valid} valid`} sub={`${s.phones.invalid} invalid · ${s.phones.fixed} fixed`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card">
              <h2 className="font-semibold text-[#1a2d70] mb-2">Sheets</h2>
              <ul className="space-y-2 text-sm">
                {s.sheets.map((sh) => (
                  <li key={sh.name}><strong>{sh.name}</strong>: {sh.rows} rows<p className="text-xs text-gray-400">{sh.columns.join(' · ')}</p></li>
                ))}
              </ul>
            </section>
            <section className="card">
              <h2 className="font-semibold text-[#1a2d70] mb-2">Names we could not match</h2>
              {s.unmappedInsurers.length === 0 && s.unmappedProducts.length === 0 ? <p className="text-sm text-gray-500">Every insurer and product was recognised.</p> : (
                <ul className="space-y-1 text-sm">
                  {s.unmappedInsurers.map((u) => <li key={u.raw}>Insurer “{u.raw}” × {u.count}{u.suggestion ? ` (closest: ${u.suggestion})` : ''}</li>)}
                  {s.unmappedProducts.map((u) => <li key={u.label}>Product “{u.label}” × {u.count}</li>)}
                </ul>
              )}
              <p className="mt-2 text-xs text-gray-400">These rows still import and are flagged. Add the spelling to an insurer on the Insurers page, then import again.</p>
            </section>
          </div>
          <section className="card p-0 overflow-x-auto">
            <h2 className="font-semibold text-[#1a2d70] px-5 pt-4">Sample of cleaned rows</h2>
            <table className="w-full text-sm mt-2">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-3 py-2 text-left">Sheet/row</th><th className="px-3 py-2 text-left">Group</th><th className="px-3 py-2 text-left">Holder</th><th className="px-3 py-2 text-left">Product</th><th className="px-3 py-2 text-left">Insurer</th><th className="px-3 py-2 text-left">Premium</th><th className="px-3 py-2 text-left">Month</th><th className="px-3 py-2 text-left">Phones</th><th className="px-3 py-2 text-left">Staff</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {preview.sample.map((r) => (
                  <tr key={`${r.sheet}-${r.row}`}>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">{r.sheet} {r.row}</td><td className="px-3 py-2">{r.family}</td><td className="px-3 py-2">{r.holder}</td><td className="px-3 py-2">{r.product}</td>
                    <td className="px-3 py-2">{r.insurer}{r.insurerMatch === 'fuzzy' && <span className="ml-1 text-[10px] bg-blue-100 text-blue-700 px-1.5 rounded-full">fixed</span>}</td>
                    <td className="px-3 py-2">{formatCurrency(r.premium)}</td><td className="px-3 py-2">{r.month ? new Date(r.month).toLocaleDateString('en-AU', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—'}</td>
                    <td className="px-3 py-2 text-xs">{r.phones.join(', ')}</td><td className="px-3 py-2">{r.assignedTo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="card p-0 overflow-x-auto">
            <h2 className="font-semibold text-[#1a2d70] px-5 pt-4">Error report ({preview.issueCount})</h2>
            <table className="w-full text-sm mt-2">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-3 py-2 text-left">Level</th><th className="px-3 py-2 text-left">Sheet</th><th className="px-3 py-2 text-left">Row</th><th className="px-3 py-2 text-left">Column</th><th className="px-3 py-2 text-left">Problem</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {preview.issues.slice(0, 100).map((i) => (
                  <tr key={`${i.sheet}-${i.row}-${i.field}-${i.message}`}><td className="px-3 py-2"><span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${LEVEL[i.level]}`}>{i.level}</span></td><td className="px-3 py-2">{i.sheet}</td><td className="px-3 py-2">{i.row}</td><td className="px-3 py-2">{i.field}</td><td className="px-3 py-2">{i.message}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      <section className="card p-0 overflow-x-auto">
        <h2 className="font-semibold text-[#1a2d70] px-5 pt-4">Import history</h2>
        <table className="w-full text-sm mt-2">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-3 py-2 text-left">When</th><th className="px-3 py-2 text-left">File</th><th className="px-3 py-2 text-left">By</th><th className="px-3 py-2 text-left">Policies</th><th className="px-3 py-2 text-left">Error report</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {history.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-gray-400">No imports yet</td></tr>}
            {history.map((b) => (
              <tr key={b._id}>
                <td className="px-3 py-2">{formatDate(b.createdAt)}</td><td className="px-3 py-2">{b.fileName}</td><td className="px-3 py-2">{b.uploadedByName}</td><td className="px-3 py-2">{b.summary?.policies}</td>
                <td className="px-3 py-2"><a className="text-[#3b9bd5] font-semibold hover:underline" href={`${BASE}/api/imports/${b._id}/issues.csv`}>Download CSV</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
