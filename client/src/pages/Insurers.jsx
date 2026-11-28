import { useState } from 'react';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { LINE_LABELS } from '../lib/format';
import { useAuth } from '../auth/AuthContext';
import { Badge, ErrorBanner, Field, Loading, Modal, PageHeader } from '../components/ui';

export default function Insurers() {
  const { isAdmin } = useAuth();
  const insurers = useApi('/insurers', { all: isAdmin ? 'true' : undefined });
  const products = useApi('/products');
  const [line, setLine] = useState('');
  const [aliasFor, setAliasFor] = useState(null);
  const [adding, setAdding] = useState(false);
  const list = (insurers.data?.insurers || []).filter((i) => !line || i.lines.includes(line));

  return (
    <div>
      <PageHeader
        title="Insurers & products"
        subtitle="Each product line maps to the insurers that sell it. Spelling variants from the register are kept as aliases."
        actions={isAdmin && <button type="button" className="btn-primary" onClick={() => setAdding(true)}>Add insurer</button>}
      />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by product line">
        {['', ...Object.keys(LINE_LABELS)].map((l) => (
          <button type="button" key={l || 'all'} aria-pressed={line === l} onClick={() => setLine(l)} className={line === l ? 'btn-primary' : 'btn-secondary'}>
            {l ? LINE_LABELS[l] : 'All lines'}
          </button>
        ))}
      </div>
      <ErrorBanner error={insurers.error} />
      <div className="card mb-8 overflow-x-auto">
        {insurers.loading && !insurers.data ? <Loading /> : (
          <table className="table">
            <thead><tr><th scope="col">Insurer</th><th scope="col">Lines</th><th scope="col">Known spellings</th>{isAdmin && <th scope="col"><span className="sr-only">Actions</span></th>}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((i) => (
                <tr key={i._id}>
                  <td><p className="font-medium">{i.name}</p><p className="text-xs text-slate-500">{i.legalName}</p>{!i.active && <Badge colour="red">Inactive</Badge>}</td>
                  <td className="space-x-1 whitespace-nowrap">{i.lines.map((l) => <Badge key={l} colour="blue">{LINE_LABELS[l]}</Badge>)}</td>
                  <td className="max-w-md text-xs text-slate-600">{i.aliases.join(' · ')}</td>
                  {isAdmin && (
                    <td className="whitespace-nowrap text-right">
                      <button type="button" className="btn-secondary" onClick={() => setAliasFor(i)}>Add spelling</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <h2 className="mb-3 text-lg font-semibold">Products</h2>
      <div className="card overflow-x-auto">
        {products.loading && !products.data ? <Loading /> : (
          <table className="table">
            <thead><tr><th scope="col">Product</th><th scope="col">Line</th><th scope="col">Code</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(products.data?.products || []).filter((p) => !line || p.line === line).map((p) => (
                <tr key={p._id}><td>{p.name}</td><td>{LINE_LABELS[p.line]}</td><td className="font-mono text-xs">{p.code}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {aliasFor && <AliasModal insurer={aliasFor} onClose={() => setAliasFor(null)} onSaved={() => { setAliasFor(null); insurers.reload(); }} />}
      {adding && <InsurerModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); insurers.reload(); }} />}
    </div>
  );
}

function AliasModal({ insurer, onClose, onSaved }) {
  const [alias, setAlias] = useState('');
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault();
    try {
      await api(`/insurers/${insurer._id}/aliases`, { method: 'POST', body: { alias } });
      onSaved();
    } catch (err) {
      setError(err);
    }
  }
  return (
    <Modal title={`Add a spelling for ${insurer.name}`} onClose={onClose}>
      <ErrorBanner error={error} />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Spelling as typed in the register" id="alias"><input id="alias" className="input" value={alias} onChange={(e) => setAlias(e.target.value)} required /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn-primary" disabled={!alias}>Add</button></div>
      </form>
    </Modal>
  );
}

function InsurerModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', legalName: '', lines: [] });
  const [error, setError] = useState(null);
  const toggle = (l) => setForm({ ...form, lines: form.lines.includes(l) ? form.lines.filter((x) => x !== l) : [...form.lines, l] });
  async function submit(e) {
    e.preventDefault();
    try {
      await api('/insurers', { method: 'POST', body: { ...form, aliases: [form.name.toUpperCase()] } });
      onSaved();
    } catch (err) {
      setError(err);
    }
  }
  return (
    <Modal title="Add insurer" onClose={onClose}>
      <ErrorBanner error={error} />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Brand name" id="i-name"><input id="i-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
        <Field label="Legal name" id="i-legal"><input id="i-legal" className="input" value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} /></Field>
        <fieldset>
          <legend className="label">Product lines</legend>
          <div className="flex flex-wrap gap-3">
            {Object.entries(LINE_LABELS).map(([k, v]) => (
              <label key={k} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={form.lines.includes(k)} onChange={() => toggle(k)} />{v}</label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn-primary" disabled={!form.name}>Save</button></div>
      </form>
    </Modal>
  );
}
