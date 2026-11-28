import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { formatPhone } from '../lib/format';
import { Badge, Empty, ErrorBanner, Field, Loading, Modal, PageHeader, Pagination } from '../components/ui';

export default function Customers() {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const { data, error, loading } = useApi('/customers', { q: search, page, limit: 25 });

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Every policy holder, grouped into families by the register's group code."
        actions={<button type="button" className="btn-primary" onClick={() => setCreating(true)}>Add customer</button>}
      />
      <form
        className="mb-4 flex gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSearch(q);
        }}
      >
        <label htmlFor="customer-search" className="sr-only">Search customers</label>
        <input id="customer-search" className="input max-w-md" placeholder="Name, phone number or referrer code" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className="btn-secondary">Search</button>
      </form>
      <ErrorBanner error={error} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : data?.customers?.length ? (
          <table className="table">
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Family</th><th scope="col">Phone</th><th scope="col">Referrer</th><th scope="col">Flags</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.customers.map((c) => {
                const phone = c.phones?.find((p) => p.valid);
                return (
                  <tr key={c._id}>
                    <td>
                      <Link className="font-medium text-brand-700 hover:underline" to={`/customers/${c._id}`}>{c.title ? `${c.title} ` : ''}{c.fullName}</Link>
                      {c.isBusiness && <span className="ml-2"><Badge colour="purple">Business</Badge></span>}
                    </td>
                    <td>{c.family?.code || '—'}</td>
                    <td className="whitespace-nowrap">{phone ? formatPhone(phone.e164) : <span className="text-red-700">No valid number</span>}</td>
                    <td>{c.referrerCode || '—'}</td>
                    <td className="space-x-1">{(c.flags || []).map((f) => <Badge key={f} colour="amber">{f}</Badge>)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>No customers found.</Empty>}
        {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />}
      </div>
      {creating && <CreateCustomer onClose={() => setCreating(false)} />}
    </div>
  );
}

function CreateCustomer({ onClose }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', familyCode: '', phones: '', email: '' });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      const { customer } = await api('/customers', { method: 'POST', body: { ...form, phones: form.phones ? [form.phones] : [] } });
      navigate(`/customers/${customer._id}`);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Modal title="Add customer" onClose={onClose}>
      <ErrorBanner error={error} />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" id="c-name"><input id="c-name" className="input" value={form.fullName} onChange={set('fullName')} required /></Field>
        <Field label="Family / group code" id="c-family" hint="Existing code to join a family, or a new code"><input id="c-family" className="input" value={form.familyCode} onChange={set('familyCode')} /></Field>
        <Field label="Phone number(s)" id="c-phone" hint="Separate several numbers with commas"><input id="c-phone" className="input" value={form.phones} onChange={set('phones')} /></Field>
        <Field label="Email" id="c-email"><input id="c-email" type="email" className="input" value={form.email} onChange={set('email')} /></Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={!form.fullName}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
