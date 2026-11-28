import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { formatPhone } from '../lib/format';
import { Badge, ErrorBanner, Field, Loading, PageHeader } from '../components/ui';

export default function CustomerDetail() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/customers/${id}`);
  const [editing, setEditing] = useState(false);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBanner error={error} />;
  const { customer, relatives } = data;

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
        <section className="card p-5 lg:col-span-2" aria-labelledby="family-h">
          <h2 id="family-h" className="mb-3 font-semibold">Family members</h2>
          {relatives.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {relatives.map((r) => (
                <li key={r._id} className="py-2"><Link className="text-brand-700 hover:underline" to={`/customers/${r._id}`}>{r.title ? `${r.title} ` : ''}{r.fullName}</Link></li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No other members in this family.</p>}
        </section>
      </div>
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
