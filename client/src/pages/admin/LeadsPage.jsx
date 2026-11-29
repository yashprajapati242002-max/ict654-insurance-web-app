import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { POLICY_TYPE_LABELS, telLink } from '../../utils/helpers';

export const RULE_LABELS = { RENEWAL_DUE: 'Renewal due', LAPSED: 'Win back', CROSS_SELL_GAP: 'Cover gap', FAMILY_UPSELL: 'Family upsell' };
const RULE_COLORS = { RENEWAL_DUE: 'bg-red-100 text-red-700', LAPSED: 'bg-amber-100 text-amber-700', CROSS_SELL_GAP: 'bg-blue-100 text-blue-700', FAMILY_UPSELL: 'bg-emerald-100 text-emerald-700' };
const OUTCOME_LABELS = { interested: 'Interested', quoted: 'Quoted', sold: 'Sold', not_interested: 'Not interested', no_answer: 'No answer', wrong_number: 'Wrong number', do_not_contact: 'Do not contact (unsubscribe)' };
const OUTCOME_STATUS = { interested: 'contacted', quoted: 'contacted', sold: 'won', not_interested: 'lost', no_answer: 'contacted', wrong_number: 'closed', do_not_contact: 'closed' };
const hasConsent = (c) => Object.values(c || {}).includes('granted');

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" role="dialog" aria-modal="true" aria-label={title}>
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between">
          <h2 className="text-white font-bold">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none" aria-label="Close">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ status: 'open', rule: '', mine: '', minScore: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ data: [], total: 0 });
  const [fairness, setFairness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [explain, setExplain] = useState(null);
  const [working, setWorking] = useState(null);
  const LIMIT = 25;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const [r, f] = await Promise.all([api.get('/leads', { params }), api.get('/leads/fairness')]);
      setData(r.data);
      setFairness(f.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load leads');
    } finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  const generate = async () => {
    setBusy(true);
    try {
      const r = await api.post('/leads/generate');
      toast.success(`Found ${r.data.candidates} opportunities: ${r.data.created} new, ${r.data.refreshed} updated`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not find leads');
    } finally { setBusy(false); }
  };

  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };
  const pages = Math.max(1, Math.ceil((data.total || 0) / LIMIT));

  return (
    <div className="space-y-5 page-enter">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[#1a2d70]">🎯 Leads</h1>
          <p className="text-gray-500 text-sm mt-0.5">Opportunities found in our own data, best first. PolicyNest never contacts anyone by itself.</p>
        </div>
        {['owner', 'manager'].includes(user?.role) && (
          <button onClick={generate} disabled={busy} className="btn-primary text-sm py-2.5">{busy ? 'Finding leads…' : '✨ Find new leads'}</button>
        )}
      </div>

      <div className="bg-sky-50 border border-sky-100 rounded-xl px-4 py-3 text-sm text-sky-900">
        Before offering a <strong>new</strong> product, check the customer has agreed to marketing (Spam Act 2003) and is not on the Do Not Call Register. Renewal leads are service calls about cover they already hold.
      </div>

      <div className="card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-semibold text-gray-600">Status
          <select className="input-field mt-1 py-2" value={filters.status} onChange={set('status')}>
            <option value="open">Open</option><option value="">All</option><option value="contacted">Contacted</option><option value="won">Won</option><option value="lost">Lost</option><option value="closed">Closed</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-gray-600">Type
          <select className="input-field mt-1 py-2" value={filters.rule} onChange={set('rule')}>
            <option value="">All types</option>
            {Object.entries(RULE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-gray-600">Minimum score
          <select className="input-field mt-1 py-2" value={filters.minScore} onChange={set('minScore')}>
            <option value="">Any</option><option value="40">40+</option><option value="60">60+</option><option value="80">80+</option>
          </select>
        </label>
        <label className="flex items-end gap-2 text-sm text-gray-700 pb-2">
          <input type="checkbox" checked={filters.mine === 'true'} onChange={(e) => { setPage(1); setFilters({ ...filters, mine: e.target.checked ? 'true' : '' }); }} /> Only my leads
        </label>
      </div>

      <div className="card p-0 overflow-x-auto">
        {loading ? (
          <div className="p-10 text-center text-gray-400">Loading…</div>
        ) : data.data.length === 0 ? (
          <div className="p-10 text-center text-gray-400">No leads here. Press “Find new leads” after an import.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr><th className="px-4 py-3 text-left">Score</th><th className="px-4 py-3 text-left">Customer</th><th className="px-4 py-3 text-left">Opportunity</th><th className="px-4 py-3 text-left">Consent</th><th className="px-4 py-3 text-left">Owner</th><th className="px-4 py-3 text-left">Status</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.data.map((l) => (
                <tr key={l._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <button onClick={() => setExplain(l)} className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1a2d70] to-[#3b9bd5] text-white font-bold" aria-label={`Score ${l.score}, show why`}>{l.score}</button>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/customers/${l.customer?._id}`} className="font-semibold text-[#1a2d70] hover:underline">{l.customer?.name}</Link>
                    <div className="text-xs text-gray-400">{l.customer?.groupCode}{l.customer?.phone ? ` · ${l.customer.phone}` : ' · no valid phone'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{l.title}</div>
                    <span className={`inline-block mt-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${RULE_COLORS[l.rule]}`}>{RULE_LABELS[l.rule]}</span>
                    <div className="text-xs text-gray-500 mt-1">{l.reasons.join(' · ')}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {!l.requiresConsent ? <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-semibold">Service call</span>
                      : hasConsent(l.consent) ? <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-semibold">Consent given</span>
                        : <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold">Ask first</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{l.assignedTo?.name || <span className="text-gray-300">Unassigned</span>}</td>
                  <td className="px-4 py-3">
                    <span className="capitalize text-gray-700">{l.status}</span>
                    {l.outcome?.result && <div className="text-xs text-gray-400">{OUTCOME_LABELS[l.outcome.result] || l.outcome.result.replace(/_/g, ' ')}</div>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {l.customer?.phone && <a href={telLink(l.customer.phone)} className="text-xs text-green-700 border border-green-200 px-2.5 py-1.5 rounded-lg mr-2">📞</a>}
                    <button onClick={() => setWorking(l)} className="text-xs font-semibold text-white bg-[#1a2d70] px-3 py-1.5 rounded-lg">Work lead</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-sm text-gray-500">
            <span>{data.total} leads</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 rounded-lg border disabled:opacity-40">Previous</button>
              <span className="px-2 py-1">Page {page} of {pages}</span>
              <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1 rounded-lg border disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {fairness && fairness.leads > 0 && (
        <section className="card" aria-labelledby="fair-h">
          <h2 id="fair-h" className="font-heading font-bold text-[#1a2d70]">⚖️ Fairness check</h2>
          <p className="text-sm text-gray-500 mt-1">The score never uses {fairness.excludedFromScore.join(', ')}. Average scores are compared across groups, and a gap over {fairness.gapLimit} points is flagged for review.</p>
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            {[['By region (phone area code)', fairness.byRegion], ['Individuals and businesses', fairness.byCustomerType]].map(([label, g]) => (
              <div key={label} className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-700">{label}</p>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${g.withinLimit ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>Gap {g.gap}{g.withinLimit ? ': OK' : ': review'}</span>
                </div>
                <ul className="mt-2 text-sm text-gray-600 space-y-0.5">{g.rows.map((r) => <li key={r.group}>{r.group}: average {r.averageScore} ({r.count} leads)</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {explain && (
        <Modal title={`Why ${explain.customer?.name} scores ${explain.score}`} onClose={() => setExplain(null)}>
          <ul className="space-y-2 text-sm">
            {explain.scoreBreakdown.map((b) => (
              <li key={`${b.factor}-${b.reason}`} className="flex justify-between gap-4">
                <span><strong>{b.factor}:</strong> {b.reason}</span>
                <span className={b.points < 0 ? 'text-red-600 font-bold' : 'text-emerald-600 font-bold'}>{b.points > 0 ? '+' : ''}{b.points}</span>
              </li>
            ))}
          </ul>
          {explain.suggestedLine && <p className="mt-4 text-xs text-gray-500">Suggested cover: {POLICY_TYPE_LABELS[explain.suggestedLine] || explain.suggestedLine}</p>}
        </Modal>
      )}
      {working && <WorkLead lead={working} onClose={() => setWorking(null)} onSaved={() => { setWorking(null); load(); }} />}
    </div>
  );
}

function WorkLead({ lead, onClose, onSaved }) {
  const [team, setTeam] = useState([]);
  const [assignedTo, setAssignedTo] = useState(lead.assignedTo?._id || '');
  const [result, setResult] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [consentGiven, setConsentGiven] = useState(hasConsent(lead.consent));
  const needsConsent = lead.requiresConsent && !consentGiven;

  useEffect(() => { api.get('/staff/team').then((r) => setTeam(r.data.data)).catch(() => {}); }, []);

  const recordConsent = async () => {
    try {
      await Promise.all(['phone', 'sms', 'email'].map((channel) => api.post('/consents', { customer: lead.customer._id, channel, status: 'granted', source: 'Verbal, lead call' })));
      setConsentGiven(true);
      toast.success('Consent recorded');
    } catch (err) { toast.error(err.response?.data?.message || 'Could not record consent'); }
  };

  const submit = async (e) => {
    e.preventDefault();
    const body = {};
    if (assignedTo !== (lead.assignedTo?._id || '')) body.assignedTo = assignedTo || null;
    if (result) { body.status = OUTCOME_STATUS[result]; body.outcome = { result, note }; }
    if (!Object.keys(body).length) return onClose();
    setSaving(true);
    try {
      await api.patch(`/leads/${lead._id}`, body);
      toast.success('Lead updated');
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save');
    } finally { setSaving(false); }
    return undefined;
  };

  return (
    <Modal title={`Work lead: ${lead.customer?.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-600">{lead.title}</p>
        {needsConsent && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
            This is a marketing lead. Ask if they are happy to hear about other cover before you offer anything.
            <button type="button" onClick={recordConsent} className="block mt-2 text-xs font-bold bg-amber-500 text-white px-3 py-1.5 rounded-lg">They agreed: record consent</button>
          </div>
        )}
        <label className="block text-xs font-semibold text-gray-600">Owner
          <select className="input-field mt-1 py-2" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
            <option value="">Unassigned</option>
            {team.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-gray-600">Call outcome
          <select className="input-field mt-1 py-2" value={result} onChange={(e) => setResult(e.target.value)}>
            <option value="">Not called yet</option>
            {Object.entries(OUTCOME_LABELS).map(([k, v]) => <option key={k} value={k} disabled={needsConsent && ['interested', 'quoted', 'sold'].includes(k)}>{v}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-gray-600">Note
          <textarea className="input-field mt-1" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600">Cancel</button>
          <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] text-white text-sm font-bold disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
