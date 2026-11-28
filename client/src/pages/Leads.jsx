import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { formatPhone } from '../lib/format';
import { Badge, Empty, ErrorBanner, Field, Loading, Modal, PageHeader, Pagination } from '../components/ui';

export const RULE_LABELS = { RENEWAL_DUE: 'Renewal due, no owner', CROSS_SELL_GAP: 'Cover gap', LAPSED: 'Win back', FAMILY_UPSELL: 'Family upsell' };
const OUTCOME_LABELS = { interested: 'Interested', quoted: 'Quoted', sold: 'Sold', not_interested: 'Not interested', no_answer: 'No answer', wrong_number: 'Wrong number', do_not_contact: 'Do not contact (unsubscribe)' };
const OUTCOME_STATUS = { interested: 'contacted', quoted: 'contacted', sold: 'won', not_interested: 'lost', no_answer: 'contacted', wrong_number: 'closed', do_not_contact: 'closed' };

function hasConsent(consent) {
  return Object.values(consent || {}).includes('granted');
}

export default function Leads() {
  const [filters, setFilters] = useState({ status: 'open', rule: '', mine: '', minScore: '' });
  const [page, setPage] = useState(1);
  const [working, setWorking] = useState(null);
  const [explain, setExplain] = useState(null);
  const [genMsg, setGenMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useApi('/leads', { ...filters, page, limit: 25 });
  const fairness = useApi('/leads/fairness');
  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  async function generate() {
    setBusy(true);
    try {
      const r = await api('/leads/generate', { method: 'POST' });
      setGenMsg(`Found ${r.candidates} opportunities: ${r.created} new, ${r.refreshed} updated, ${r.closed} closed as no longer relevant.`);
      reload();
      fairness.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle="Opportunities found in our own data, best first. Leads are for staff to follow up: PolicyNest never contacts customers by itself."
        actions={<button type="button" className="btn-primary" onClick={generate} disabled={busy}>{busy ? 'Finding leads…' : 'Find new leads'}</button>}
      />
      {genMsg && <p role="status" className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">{genMsg}</p>}
      <p className="mb-4 rounded-md bg-sky-50 p-3 text-sm text-sky-900">
        Before offering a <strong>new</strong> product, check the customer has agreed to marketing (Spam Act 2003) and is not on the Do Not Call Register. Renewal leads are service calls about cover they already hold.
      </p>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm">Status
          <select className="input mt-1" value={filters.status} onChange={set('status')}>
            <option value="open">Open</option><option value="">All</option><option value="contacted">Contacted</option><option value="won">Won</option><option value="lost">Lost</option><option value="closed">Closed</option>
          </select>
        </label>
        <label className="text-sm">Type
          <select className="input mt-1" value={filters.rule} onChange={set('rule')}>
            <option value="">All types</option>
            {Object.entries(RULE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-sm">Minimum score
          <select className="input mt-1" value={filters.minScore} onChange={set('minScore')}>
            <option value="">Any</option><option value="40">40+</option><option value="60">60+</option><option value="80">80+</option>
          </select>
        </label>
        <label className="flex items-end gap-2 text-sm">
          <input type="checkbox" checked={filters.mine === 'true'} onChange={(e) => { setPage(1); setFilters({ ...filters, mine: e.target.checked ? 'true' : '' }); }} /> Only mine
        </label>
      </div>
      <ErrorBanner error={error} />
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : data?.leads?.length ? (
          <table className="table">
            <thead><tr><th scope="col">Score</th><th scope="col">Customer</th><th scope="col">Opportunity</th><th scope="col">Consent</th><th scope="col">Owner</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.leads.map((l) => {
                const phone = l.customer?.phones?.find((p) => p.valid);
                return (
                  <tr key={l._id}>
                    <td><button type="button" className="font-semibold text-brand-700 underline decoration-dotted" onClick={() => setExplain(l)} aria-label={`Score ${l.score}, show why`}>{l.score}</button></td>
                    <td><Link className="font-medium text-brand-700 hover:underline" to={`/customers/${l.customer?._id}`}>{l.customer?.fullName}</Link><p className="text-xs text-slate-500">{l.family?.code}{phone ? ` · ${formatPhone(phone.e164)}` : ' · no valid phone'}</p></td>
                    <td><p>{l.title}</p><p className="text-xs text-slate-500">{RULE_LABELS[l.rule]}: {l.reasons.join('; ')}</p></td>
                    <td>{!l.requiresConsent ? <Badge colour="slate">Service call</Badge> : hasConsent(l.consent) ? <Badge colour="green">Consent given</Badge> : <Badge colour="amber">Ask first</Badge>}</td>
                    <td>{l.assignedTo?.name || <span className="text-slate-400">Unassigned</span>}</td>
                    <td><Badge colour={l.status === 'won' ? 'green' : l.status === 'lost' ? 'red' : 'slate'}>{l.status}</Badge>{l.outcome?.result && <p className="text-xs text-slate-500">{OUTCOME_LABELS[l.outcome.result] || l.outcome.result}</p>}</td>
                    <td className="text-right"><button type="button" className="btn-secondary" onClick={() => setWorking(l)}>Work lead</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>No leads here. Press “Find new leads” after an import.</Empty>}
        {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />}
      </div>

      {fairness.data && fairness.data.leads > 0 && (
        <section className="card mt-6 p-5" aria-labelledby="fair-h">
          <h2 id="fair-h" className="font-semibold">Fairness check</h2>
          <p className="mt-1 text-sm text-slate-600">The score never uses {fairness.data.excludedFromScore.join(', ')}. Average scores are compared across groups; a gap over {fairness.data.gapLimit} points is flagged for review.</p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {[['By region (phone area code)', fairness.data.byRegion], ['Individuals vs businesses', fairness.data.byCustomerType]].map(([label, g]) => (
              <div key={label}>
                <p className="text-sm font-medium">{label} {g.withinLimit ? <Badge colour="green">Gap {g.gap}: OK</Badge> : <Badge colour="red">Gap {g.gap}: review</Badge>}</p>
                <ul className="mt-1 text-sm text-slate-600">{g.rows.map((r) => <li key={r.group}>{r.group}: average {r.averageScore} ({r.count} leads)</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {explain && (
        <Modal title={`Why ${explain.customer?.fullName} scores ${explain.score}`} onClose={() => setExplain(null)}>
          <ul className="space-y-2 text-sm">
            {explain.scoreBreakdown.map((b, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <li key={i} className="flex justify-between gap-4"><span><strong>{b.factor}:</strong> {b.reason}</span><span className={b.points < 0 ? 'text-red-700' : 'text-emerald-700'}>{b.points > 0 ? '+' : ''}{b.points}</span></li>
            ))}
          </ul>
        </Modal>
      )}
      {working && <WorkLead lead={working} onClose={() => setWorking(null)} onSaved={() => { setWorking(null); reload(); }} />}
    </div>
  );
}

function WorkLead({ lead, onClose, onSaved }) {
  const team = useApi('/users');
  const [assignedTo, setAssignedTo] = useState(lead.assignedTo?._id || '');
  const [result, setResult] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);
  const [consentGiven, setConsentGiven] = useState(hasConsent(lead.consent));
  const needsConsent = lead.requiresConsent && !consentGiven;

  async function submit(e) {
    e.preventDefault();
    setError(null);
    const body = {};
    if (assignedTo !== (lead.assignedTo?._id || '')) body.assignedTo = assignedTo || null;
    if (result) {
      body.status = OUTCOME_STATUS[result];
      body.outcome = { result, note };
    }
    try {
      await api(`/leads/${lead._id}`, { method: 'PATCH', body });
      onSaved();
    } catch (err) {
      setError(err);
    }
  }

  async function recordConsent() {
    setError(null);
    try {
      await api('/consents', { method: 'POST', body: { customer: lead.customer._id, channel: 'phone', status: 'granted', source: 'Verbal, during call' } });
      setConsentGiven(true);
      setNote((n) => n || 'Customer agreed to hear about other products');
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Modal title={`Work lead: ${lead.customer?.fullName}`} onClose={onClose}>
      <p className="mb-3 text-sm">{lead.title}</p>
      {needsConsent && (
        <div className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          No marketing consent recorded. Ask before offering anything new.
          <button type="button" className="btn-secondary mt-2" onClick={recordConsent}>Customer agreed: record consent</button>
        </div>
      )}
      <ErrorBanner error={error} />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Owner" id="l-owner">
          <select id="l-owner" className="input" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
            <option value="">Unassigned</option>
            {(team.data?.users || []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </Field>
        <Field label="Call outcome" id="l-outcome" hint="A lead can only be closed with an outcome">
          <select id="l-outcome" className="input" value={result} onChange={(e) => setResult(e.target.value)}>
            <option value="">Not called yet</option>
            {Object.entries(OUTCOME_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Note" id="l-note"><textarea id="l-note" rows={3} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn-primary">Save</button></div>
      </form>
    </Modal>
  );
}
