import { useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { formatAUD, formatDateTime, formatMonth } from '../lib/format';
import { Badge, ErrorBanner, PageHeader, StatCard } from '../components/ui';

const BASE = import.meta.env.VITE_API_URL || '';

export default function Import() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState('');
  const history = useApi('/imports');

  async function send(path) {
    const form = new FormData();
    form.append('file', file);
    return api(path, { method: 'POST', body: form });
  }

  async function runPreview() {
    setBusy('preview'); setError(null); setResult(null);
    try { setPreview(await send('/imports/preview')); } catch (err) { setError(err); } finally { setBusy(''); }
  }

  async function runImport() {
    setBusy('import'); setError(null);
    try { setResult(await send('/imports')); setPreview(null); history.reload(); } catch (err) { setError(err); } finally { setBusy(''); }
  }

  const s = preview?.summary;
  return (
    <div>
      <PageHeader title="Import the Excel register" subtitle="Reads every sheet by its column headings. Preview first: nothing is saved until you press Import." />
      <div className="card mb-6 p-5">
        <p className="mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">Development and demos use the <strong>fake Australian dataset only</strong>. Never upload the client's original spreadsheet to a shared or hosted environment.</p>
        <label htmlFor="file" className="label">Workbook (.xlsx, up to 10 MB)</label>
        <input id="file" type="file" accept=".xlsx" className="block text-sm" onChange={(e) => { setFile(e.target.files[0] || null); setPreview(null); setResult(null); }} />
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-secondary" disabled={!file || busy} onClick={runPreview}>{busy === 'preview' ? 'Reading…' : 'Preview'}</button>
          <button type="button" className="btn-primary" disabled={!preview || busy} onClick={runImport}>{busy === 'import' ? 'Importing…' : 'Import'}</button>
        </div>
      </div>
      <ErrorBanner error={error} />

      {result && (
        <div role="status" className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          Imported {result.summary.policies} policies for {result.summary.customers} customers in {result.summary.families} families, and created {result.summary.created?.renewals ?? 0} renewals. {result.issueCount} rows need a look: download the error report below.
        </div>
      )}

      {s && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Rows read" value={s.rowsRead} hint={`${s.duplicateRowsMerged} repeated on department sheets, merged`} />
            <StatCard label="Policies" value={s.policies} hint={`${s.customers} customers · ${s.families} families`} />
            <StatCard label="Insurer names" value={`${s.insurer.exact + s.insurer.fuzzy} matched`} hint={`${s.insurer.fuzzy} from misspellings · ${s.insurer.unmapped} unknown · ${s.insurer.blank} blank`} />
            <StatCard label="Phone numbers" value={`${s.phones.valid} valid`} hint={`${s.phones.invalid} invalid · ${s.phones.fixed} fixed`} />
          </div>
          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-2 font-semibold">Sheets</h2>
              <ul className="space-y-2 text-sm">
                {s.sheets.map((sh) => (
                  <li key={sh.name}><strong>{sh.name}</strong>: {sh.rows} rows{sh.skipped ? ` (skipped: ${sh.skipped})` : ''}<p className="text-xs text-slate-500">{sh.columns.join(' · ')}</p></li>
                ))}
              </ul>
            </section>
            <section className="card p-5">
              <h2 className="mb-2 font-semibold">Names we could not match</h2>
              {s.unmappedInsurers.length === 0 && s.unmappedProducts.length === 0 ? <p className="text-sm text-slate-500">Every insurer and product was recognised.</p> : (
                <ul className="space-y-1 text-sm">
                  {s.unmappedInsurers.map((u) => <li key={u.raw}><Badge colour="amber">Insurer</Badge> “{u.raw}” × {u.count}{u.suggestion ? ` (closest: ${u.suggestion})` : ''}</li>)}
                  {s.unmappedProducts.map((u) => <li key={u.label}><Badge colour="amber">Product</Badge> “{u.label}” × {u.count}</li>)}
                </ul>
              )}
              <p className="mt-2 text-xs text-slate-500">These rows still import and are flagged. Add the spelling to an insurer on the Insurers page, then import again.</p>
            </section>
          </div>
          <section className="card mb-6 overflow-x-auto">
            <h2 className="px-5 pt-4 font-semibold">Sample of cleaned rows</h2>
            <table className="table mt-2">
              <thead><tr><th scope="col">Sheet/row</th><th scope="col">Family</th><th scope="col">Holder</th><th scope="col">Product</th><th scope="col">Insurer</th><th scope="col">Premium</th><th scope="col">Month</th><th scope="col">Phones</th><th scope="col">Owner</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {preview.sample.map((r) => (
                  <tr key={`${r.sheet}-${r.row}`}>
                    <td className="whitespace-nowrap text-xs">{r.sheet} {r.row}</td><td>{r.family}</td><td>{r.holder}</td><td>{r.product}</td>
                    <td>{r.insurer}{r.insurerMatch === 'fuzzy' && <Badge colour="blue">fixed</Badge>}</td>
                    <td>{formatAUD(r.premium)}</td><td>{formatMonth(r.month)}</td><td className="text-xs">{r.phones.join(', ')}</td><td>{r.assignedTo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="card overflow-x-auto">
            <h2 className="px-5 pt-4 font-semibold">Error report ({preview.issueCount})</h2>
            <table className="table mt-2">
              <thead><tr><th scope="col">Level</th><th scope="col">Sheet</th><th scope="col">Row</th><th scope="col">Column</th><th scope="col">Problem</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {preview.issues.slice(0, 100).map((i, idx) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <tr key={idx}><td><Badge colour={i.level === 'error' ? 'red' : i.level === 'warning' ? 'amber' : 'slate'}>{i.level}</Badge></td><td>{i.sheet}</td><td>{i.row}</td><td>{i.field}</td><td>{i.message}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      <h2 className="mt-8 mb-3 text-lg font-semibold">Import history</h2>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th scope="col">When</th><th scope="col">File</th><th scope="col">By</th><th scope="col">Policies</th><th scope="col">Error report</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {(history.data?.batches || []).map((b) => (
              <tr key={b._id}>
                <td>{formatDateTime(b.createdAt)}</td><td>{b.fileName}</td><td>{b.uploadedByName}</td><td>{b.summary?.policies}</td>
                <td><a className="text-brand-700 underline" href={`${BASE}/api/imports/${b._id}/issues.csv`}>Download CSV</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
