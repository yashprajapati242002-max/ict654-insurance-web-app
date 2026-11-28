import { useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { formatAUD, formatDate } from '../lib/format';
import { ErrorBanner, Field, Modal } from './ui';

export const STATUS_COLOURS = { upcoming: 'slate', contacted: 'blue', quoted: 'purple', renewed: 'green', lapsed: 'red' };
export const STATUS_LABELS = { upcoming: 'Upcoming', contacted: 'Contacted', quoted: 'Quoted', renewed: 'Renewed', lapsed: 'Lapsed' };

/** Update one renewal: status, assignee, premium and a note. */
export default function RenewalActions({ renewal, onClose, onSaved }) {
  const { data: team } = useApi('/users');
  const [form, setForm] = useState({ status: renewal.status, assignedTo: renewal.assignedTo?._id || '', premium: renewal.premium ?? '', note: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const closed = !['upcoming', 'contacted', 'quoted'].includes(renewal.status);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {};
    if (form.status !== renewal.status) body.status = form.status;
    if (form.assignedTo !== (renewal.assignedTo?._id || '')) body.assignedTo = form.assignedTo || null;
    if (form.premium !== '' && Number(form.premium) !== renewal.premium) body.premium = Number(form.premium);
    if (form.note) body.note = form.note;
    try {
      await api(`/renewals/${renewal._id}`, { method: 'PATCH', body });
      onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Renewal: ${renewal.customer?.fullName || ''}`} onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">
        {renewal.policy?.product?.name || renewal.policy?.productRaw} with {renewal.policy?.insurer?.name || renewal.policy?.insurerRaw || 'unknown insurer'} · due {formatDate(renewal.dueDate)} · last premium {formatAUD(renewal.previousPremium)}
      </p>
      <ErrorBanner error={error} />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Status" id="r-status">
          <select id="r-status" className="input" value={form.status} onChange={set('status')} disabled={closed}>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Assigned to" id="r-assignee">
          <select id="r-assignee" className="input" value={form.assignedTo} onChange={set('assignedTo')}>
            <option value="">Nobody</option>
            {(team?.users || []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </Field>
        <Field label="New premium (AUD)" id="r-premium">
          <input id="r-premium" type="number" min="0" step="1" className="input" value={form.premium} onChange={set('premium')} />
        </Field>
        <Field label="Note" id="r-note" hint={form.status === 'lapsed' ? 'Required: why did the policy lapse?' : 'Call outcome, quote details…'}>
          <textarea id="r-note" rows={3} className="input" value={form.note} onChange={set('note')} required={form.status === 'lapsed'} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>Save</button>
        </div>
      </form>
      {renewal.history?.length > 0 && (
        <details className="mt-6 text-sm">
          <summary className="cursor-pointer font-medium">History ({renewal.history.length})</summary>
          <ol className="mt-2 space-y-1 text-slate-600">
            {renewal.history.map((h, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <li key={i}>{formatDate(h.at)} · {h.byName || 'system'} · {h.action}{h.to ? ` → ${h.to}` : ''}{h.note ? `: ${h.note}` : ''}</li>
            ))}
          </ol>
        </details>
      )}
    </Modal>
  );
}
