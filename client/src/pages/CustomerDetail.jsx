import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { formatAUD, formatMonth, formatPhone } from '../lib/format';
import ConsentPanel from '../components/ConsentPanel';
import RenewalActions, { STATUS_COLOURS, STATUS_LABELS } from '../components/RenewalActions';
import { Badge, ErrorBanner, Field, Loading, PageHeader } from '../components/ui';

export default function CustomerDetail() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/customers/${id}`);
  const [editing, setEditing] = useState(false);
  const [renewal, setRenewal] = useState(null);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBanner error={error} />;
  const { customer, relatives, policies = [], renewals = [] } = data;
  const openRenewals = renewals.filter((r) => ['upcoming', 'contacted', 'quoted'].includes(r.status));

  return (
    <div>
      <PageHeader
        title={`${customer.title ? `${customer.title} ` : ''}${customer.fullName}`}
        subtitle={customer.family ? `Family ${customer.family.code}` : 'No family group'}
        actions={<button type="button" className="btn-secondary" onClick={() => setEditing((v) => !v)}>{editing ? 'Close editor' : 'Edit details'}</button>}
      />
      {editing && <EditCustomer customer={customer} onSaved={() => { setEditing(false); reload(); }} />}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-5" aria-labelledby="contact-h">
          <h2 id="contact-h" className="mb-3 font-semibold">Contact</h2>
          <ul className="space-y-2 text-sm">
            {customer.phones?.length ? customer.phones.map((p) => (
              <li key={p.raw} className="flex items-center justify-between gap-2">
                <span>{p.valid ? formatPhone(p.e164) : p.raw}</span>
                {p.valid ? <Badge colour="green">{p.type === 'MOBILE' ? 'Mobile' : 'Landline'}</Badge> : <Badge colour="red" title={p.note}>Check number</Badge>}
              </li>
            )) : <li className="text-slate-500">No phone numbers</li>}
            {customer.email && <li>{customer.email}</li>}
          </ul>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <dt className="text-slate-500">Referrer</dt><dd>{customer.referrerCode || '—'}</dd>
            <dt className="text-slate-500">Agency</dt><dd>{customer.agency || '—'}</dd>
            <dt className="text-slate-500">Type</dt><dd>{customer.isBusiness ? 'Business' : 'Individual'}</dd>
          </dl>
          {customer.flags?.length > 0 && <div className="mt-3 space-x-1">{customer.flags.map((f) => <Badge key={f} colour="amber">{f}</Badge>)}</div>}
          {customer.notes && <p className="mt-3 text-sm whitespace-pre-line text-slate-600">{customer.notes}</p>}
        </section>
        <ConsentPanel customerId={customer._id} />
        <section className="card p-5" aria-labelledby="family-h">
          <h2 id="family-h" className="mb-3 font-semibold">Family members</h2>
          {relatives.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {relatives.map((r) => (
                <li key={r._id} className="py-2"><Link className="text-brand-700 hover:underline" to={`/customers/${r._id}`}>{r.title ? `${r.title} ` : ''}{r.fullName}</Link></li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No other members in this family.</p>}
        </section>
        <section className="card overflow-x-auto lg:col-span-3" aria-labelledby="pol-h">
          <h2 id="pol-h" className="px-5 pt-4 font-semibold">Policies</h2>
          {policies.length ? (
            <table className="table mt-2">
              <thead><tr><th scope="col">Product</th><th scope="col">Insurer</th><th scope="col">Premium</th><th scope="col">Last renewal</th><th scope="col">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {policies.map((p) => (
                  <tr key={p._id}>
                    <td>{p.product?.name || p.productRaw}{p.tier && <span className="block text-xs text-slate-500">{p.tier}</span>}{p.vehicle && <span className="block font-mono text-xs">{p.vehicle}</span>}</td>
                    <td>{p.insurer?.name || <span className="text-amber-700">{p.insurerRaw || '—'}</span>}</td>
                    <td>{formatAUD(p.premium)}</td>
                    <td>{formatMonth(p.lastRenewalMonth)}</td>
                    <td><Badge colour={p.status === 'active' ? 'green' : 'slate'}>{p.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="px-5 pb-4 text-sm text-slate-500">No policies yet.</p>}
        </section>
        <section className="card overflow-x-auto lg:col-span-3" aria-labelledby="ren-h">
          <h2 id="ren-h" className="px-5 pt-4 font-semibold">Open renewals</h2>
          {openRenewals.length ? (
            <table className="table mt-2">
              <thead><tr><th scope="col">Due</th><th scope="col">Premium</th><th scope="col">Owner</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {openRenewals.map((r) => (
                  <tr key={r._id}>
                    <td>{formatMonth(r.dueDate)}</td>
                    <td>{formatAUD(r.premium)}</td>
                    <td>{r.assignedTo?.name || r.assignedToName || 'Unassigned'}</td>
                    <td><Badge colour={STATUS_COLOURS[r.status]}>{STATUS_LABELS[r.status]}</Badge></td>
                    <td className="text-right"><button type="button" className="btn-secondary" onClick={() => setRenewal({ ...r, customer })}>Update</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="px-5 pb-4 text-sm text-slate-500">No open renewals.</p>}
        </section>
      </div>
      {renewal && <RenewalActions renewal={{ ...renewal, policy: policies.find((p) => p._id === renewal.policy) }} onClose={() => setRenewal(null)} onSaved={() => { setRenewal(null); reload(); }} />}
    </div>
  );
}

function EditCustomer({ customer, onSaved }) {
  const [form, setForm] = useState({
    fullName: customer.fullName,
    phones: (customer.phones || []).map((p) => p.raw).join(', '),
    email: customer.email || '',
    referrerCode: customer.referrerCode || '',
    notes: customer.notes || '',
  });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      await api(`/customers/${customer._id}`, { method: 'PATCH', body: { ...form, phones: [form.phones] } });
      onSaved();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <form onSubmit={submit} className="card mb-4 grid gap-4 p-5 md:grid-cols-2">
      <div className="md:col-span-2"><ErrorBanner error={error} /></div>
      <Field label="Full name" id="e-name"><input id="e-name" className="input" value={form.fullName} onChange={set('fullName')} required /></Field>
      <Field label="Phone number(s)" id="e-phone" hint="Comma separated"><input id="e-phone" className="input" value={form.phones} onChange={set('phones')} /></Field>
      <Field label="Email" id="e-email"><input id="e-email" type="email" className="input" value={form.email} onChange={set('email')} /></Field>
      <Field label="Referrer code" id="e-ref"><input id="e-ref" className="input" value={form.referrerCode} onChange={set('referrerCode')} /></Field>
      <div className="md:col-span-2"><Field label="Notes" id="e-notes"><textarea id="e-notes" rows={3} className="input" value={form.notes} onChange={set('notes')} /></Field></div>
      <div className="md:col-span-2 flex justify-end"><button type="submit" className="btn-primary">Save changes</button></div>
    </form>
  );
}
