import { useState } from 'react';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { useAuth } from '../auth/AuthContext';
import { Badge, ErrorBanner, Field, Loading, Modal, PageHeader } from '../components/ui';

export default function Users() {
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useApi('/users', { all: 'true' });
  const [adding, setAdding] = useState(false);
  const [actionError, setActionError] = useState(null);

  async function update(u, body) {
    setActionError(null);
    try {
      await api(`/users/${u.id}`, { method: 'PATCH', body });
      reload();
    } catch (err) {
      setActionError(err);
    }
  }

  return (
    <div>
      <PageHeader title="Staff accounts" subtitle="Admins manage logins and roles. Staff see customers, renewals and leads." actions={<button type="button" className="btn-primary" onClick={() => setAdding(true)}>Add staff member</button>} />
      <ErrorBanner error={error || actionError} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : (
          <table className="table">
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Register names</th><th scope="col">Last login</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data?.users.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.name} {!u.active && <Badge colour="red">Inactive</Badge>}</td>
                  <td>{u.email}</td>
                  <td><Badge colour={u.role === 'admin' ? 'purple' : 'slate'}>{u.role}</Badge></td>
                  <td className="text-xs">{(u.registerAliases || []).join(', ') || '—'}</td>
                  <td className="whitespace-nowrap">{formatDateTime(u.lastLoginAt)}</td>
                  <td className="space-x-2 whitespace-nowrap text-right">
                    {u.id !== me.id && (
                      <>
                        <button type="button" className="btn-secondary" onClick={() => update(u, { role: u.role === 'admin' ? 'staff' : 'admin' })}>{u.role === 'admin' ? 'Make staff' : 'Make admin'}</button>
                        <button type="button" className="btn-secondary" onClick={() => update(u, { active: !u.active })}>{u.active ? 'Deactivate' : 'Activate'}</button>
                        <button type="button" className="btn-secondary" onClick={() => update(u, { unlock: true })}>Unlock</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {adding && <AddUser onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
    </div>
  );
}

function AddUser({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff', registerAliases: '' });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    try {
      await api('/users', { method: 'POST', body: { ...form, registerAliases: form.registerAliases.split(',').map((s) => s.trim()).filter(Boolean) } });
      onSaved();
    } catch (err) {
      setError(err);
    }
  }
  return (
    <Modal title="Add staff member" onClose={onClose}>
      <ErrorBanner error={error} />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" id="u-name"><input id="u-name" className="input" value={form.name} onChange={set('name')} required /></Field>
        <Field label="Email" id="u-email"><input id="u-email" type="email" className="input" value={form.email} onChange={set('email')} required /></Field>
        <Field label="Temporary password" id="u-pw" hint="At least 10 characters with a letter and a number"><input id="u-pw" type="password" autoComplete="new-password" className="input" value={form.password} onChange={set('password')} required /></Field>
        <Field label="Role" id="u-role">
          <select id="u-role" className="input" value={form.role} onChange={set('role')}><option value="staff">Staff</option><option value="admin">Admin</option></select>
        </Field>
        <Field label="Name(s) used in the register's GIVEN TO column" id="u-alias" hint="Comma separated, e.g. MITCHELL"><input id="u-alias" className="input" value={form.registerAliases} onChange={set('registerAliases')} /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn-primary">Create account</button></div>
      </form>
    </Modal>
  );
}
