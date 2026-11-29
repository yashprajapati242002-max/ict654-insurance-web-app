import React, { useEffect, useState, useCallback, useRef } from 'react';
import { COMPANIES } from '../../utils/helpers';
import toast from 'react-hot-toast';
import api from '../../utils/api';


function fmtCur(n) {
  if (!n && n !== 0) return '—';
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000)   return `$${(n/1000).toFixed(1)}K`;
  return `$${n}`;
}

const BLANK = { company: '', premium: '', sumInsured: '', commissionRate: '', notes: '' };

/* ── Add/Edit Quote Form ────────────────────────────────────────────────── */
function QuoteForm({ policyId, customerId, policyType, initial, onSaved, onCancel }) {
  const [form, setForm]           = useState(initial || { ...BLANK });
  const [saving, setSaving]       = useState(false);
  const fileRef                   = useRef();

  const commissionAmount = Math.round(
    (Number(form.premium) || 0) * (Number(form.commissionRate) || 0) / 100
  );

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!form.company) return toast.error('Company required');
    setSaving(true);
    try {
      const payload = {
        company: form.company,
        premium: Number(form.premium) || 0,
        sumInsured: Number(form.sumInsured) || 0,
        commissionRate: Number(form.commissionRate) || 0,
        notes: form.notes,
        customerId,
        policyType,
      };
      let resp;
      if (initial?._id) {
        resp = await api.put(`/policies/${policyId}/quotations/${initial._id}`, payload);
      } else {
        resp = await api.post(`/policies/${policyId}/quotations`, payload);
      }
      onSaved(resp.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

  return (
    <form onSubmit={submit} className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
      <h4 className="text-sm font-bold text-[#1a2d70]">{initial?._id ? 'Edit Quote' : 'Add New Quote'}</h4>


      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2">
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Company *</label>
          <select name="company" value={form.company} onChange={handle} required className={inp}>
            <option value="">Select company…</option>
            {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Premium ($)</label>
          <input type="number" name="premium" value={form.premium} onChange={handle} placeholder="0" className={inp} />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Sum Insured ($)</label>
          <input type="number" name="sumInsured" value={form.sumInsured} onChange={handle} placeholder="0" className={inp} />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Commission %</label>
          <input type="number" step="0.1" name="commissionRate" value={form.commissionRate} onChange={handle} placeholder="0" className={inp} />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Commission Amt (auto)</label>
          <div className={inp + ' bg-gray-50 text-[#1a2d70] font-bold pointer-events-none'}>
            {commissionAmount > 0 ? `$${commissionAmount.toLocaleString('en-AU')}` : '—'}
          </div>
        </div>
        <div className="col-span-2">
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
          <input name="notes" value={form.notes} onChange={handle} placeholder="e.g. includes OD, covers flood…" className={inp} />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel}
          className="flex-1 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-white">
          Cancel
        </button>
        <button type="submit" disabled={saving}
          className="flex-1 py-2 rounded-lg bg-[#1a2d70] text-white text-xs font-bold hover:bg-[#3b9bd5] disabled:opacity-60">
          {saving ? 'Saving…' : initial?._id ? 'Update' : 'Add Quote'}
        </button>
      </div>
    </form>
  );
}

/* ── Quote Row ──────────────────────────────────────────────────────────── */
function QuoteRow({ quote, onEdit, onDelete, onUse, isLowest }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`Delete quote for ${quote.company}?`)) return;
    setDeleting(true);
    try { await onDelete(quote._id); }
    finally { setDeleting(false); }
  };

  return (
    <div className={`rounded-xl border px-4 py-3 ${isLowest ? 'border-emerald-300 bg-emerald-50' : 'border-gray-100 bg-white'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-[#1a2d70] text-sm">{quote.company}</span>
            {isLowest && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Lowest</span>
            )}
            {quote.selected && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Selected</span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-gray-600">
            <span><span className="text-gray-400">Premium:</span> <span className="font-black text-[#1a2d70]">{fmtCur(quote.premium)}</span></span>
            {quote.sumInsured > 0 && <span><span className="text-gray-400">SI:</span> <span className="font-semibold">{fmtCur(quote.sumInsured)}</span></span>}
            {quote.commissionRate > 0 && (
              <span>
                <span className="text-gray-400">Comm:</span>{' '}
                <span className="font-semibold text-emerald-700">{quote.commissionRate}% = ${(quote.commissionAmount||0).toLocaleString('en-AU')}</span>
              </span>
            )}
          </div>
          {quote.notes && <p className="mt-1 text-xs text-gray-500 italic">{quote.notes}</p>}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
          <button onClick={() => onEdit(quote)}
            className="text-xs text-gray-400 hover:text-gray-700 p-1.5 rounded hover:bg-gray-100 transition-colors" title="Edit">
            ✏️
          </button>
          <button onClick={handleDelete} disabled={deleting}
            className="text-xs text-gray-400 hover:text-red-600 p-1.5 rounded hover:bg-red-50 transition-colors" title="Delete">
            🗑️
          </button>
          <button onClick={() => onUse(quote)}
            className="text-xs font-bold bg-[#1a2d70] text-white px-3 py-1.5 rounded-lg hover:bg-[#3b9bd5] transition-colors">
            Use
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Quotation Panel (slide-in drawer) ──────────────────────────────────── */
export default function QuotationPanel({ policy, onClose, onUseQuote }) {
  const [quotes, setQuotes]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState(null);

  const policyId   = policy?._id;
  const customerId = policy?.customerId?._id || policy?.customerId;
  const policyType = policy?.type;

  const fetchQuotes = useCallback(async () => {
    if (!policyId) return;
    setLoading(true);
    try {
      const r = await api.get(`/policies/${policyId}/quotations`);
      setQuotes(r.data.data || []);
    } catch {
      toast.error('Failed to load quotations');
    } finally { setLoading(false); }
  }, [policyId]);

  useEffect(() => { fetchQuotes(); }, [fetchQuotes]);

  const handleSaved = (savedQuote) => {
    setQuotes(prev => {
      const idx = prev.findIndex(q => q._id === savedQuote._id);
      if (idx >= 0) {
        const next = [...prev]; next[idx] = savedQuote; return next;
      }
      return [...prev, savedQuote].sort((a,b) => a.premium - b.premium);
    });
    setShowForm(false);
    setEditing(null);
    toast.success('Quote saved');
  };

  const handleDelete = async (id) => {
    await api.delete(`/policies/${policyId}/quotations/${id}`);
    setQuotes(prev => prev.filter(q => q._id !== id));
    toast.success('Deleted');
  };

  const handleEdit = (quote) => {
    setEditing(quote);
    setShowForm(false);
  };

  const handleUse = (quote) => {
    onUseQuote?.({
      company:        quote.company,
      premium:        quote.premium,
      sumInsured:     quote.sumInsured,
      commissionRate: quote.commissionRate,
    });
    toast.success(`Using ${quote.company} quote`);
    onClose();
  };

  const lowestPremium = quotes.length > 0 ? Math.min(...quotes.map(q => q.premium || Infinity)) : null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="w-full max-w-md bg-white shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-5 py-4 flex items-start justify-between flex-shrink-0">
          <div>
            <h2 className="text-white font-black text-lg">Quotations</h2>
            <p className="text-white/70 text-xs mt-0.5 truncate max-w-[220px]">
              {policy?.customerId?.name || 'Customer'} · {policy?.type?.toUpperCase() || 'Policy'}
            </p>
          </div>
          <button onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none mt-0.5">
            ×
          </button>
        </div>

        {/* Scroll body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="py-12 text-center text-gray-400 text-sm">Loading…</div>
          ) : quotes.length === 0 && !showForm && !editing ? (
            <div className="py-12 text-center">
              <div className="text-4xl mb-2">📊</div>
              <p className="text-sm text-gray-500">No quotations yet</p>
              <p className="text-xs text-gray-400 mt-1">Add quotes from multiple companies to compare</p>
            </div>
          ) : null}

          {/* Existing quotes */}
          {quotes.map(q => (
            editing?._id === q._id ? (
              <QuoteForm
                key={q._id}
                policyId={policyId}
                customerId={customerId}
                policyType={policyType}
                initial={editing}
                onSaved={handleSaved}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <QuoteRow
                key={q._id}
                quote={q}
                isLowest={q.premium === lowestPremium && q.premium > 0}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onUse={handleUse}
              />
            )
          ))}

          {/* Add new form */}
          {showForm && !editing && (
            <QuoteForm
              policyId={policyId}
              customerId={customerId}
              policyType={policyType}
              onSaved={handleSaved}
              onCancel={() => setShowForm(false)}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-gray-100 p-4">
          {!showForm && !editing && (
            <button
              onClick={() => { setEditing(null); setShowForm(true); }}
              className="w-full py-2.5 rounded-xl border-2 border-dashed border-[#1a2d70]/30 text-[#1a2d70] text-sm font-bold hover:bg-[#1a2d70]/5 transition-colors">
              + Add Quote
            </button>
          )}
          {quotes.length > 0 && (
            <p className="text-center text-xs text-gray-400 mt-2">
              {quotes.length} quote{quotes.length !== 1 ? 's' : ''} · Click "Use" to pre-fill the renewal form
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
