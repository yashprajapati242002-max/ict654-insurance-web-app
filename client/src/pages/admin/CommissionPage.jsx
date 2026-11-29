import React, { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

/* ── Insurer badges (plain initials, not the insurers' own logos) ─────── */
function makeBadge(initials, bg) {
  return function Badge({ className = 'w-11 h-11' }) {
    return (
      <div className={`${className} rounded-xl flex items-center justify-center shadow-md flex-shrink-0 text-white font-black text-sm`} style={{ background: bg }}>
        {initials}
      </div>
    );
  };
}
const MedibankIcon = makeBadge('MB', 'linear-gradient(135deg, #1a2d70 0%, #3b9bd5 100%)');
const NrmaIcon = makeBadge('NR', 'linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)');
const QbeIcon = makeBadge('QBE', 'linear-gradient(135deg, #4338ca 0%, #6366f1 100%)');

/* ── Constants ──────────────────────────────────────────────────────────── */
const FOLDERS = [
  {
    key:       'Medibank Private',
    label:     'Medibank Private',
    shortLabel:'Medibank',
    Icon:      MedibankIcon,
    color:     'from-amber-500 to-yellow-600',
    cardActive:'from-amber-400 via-yellow-500 to-amber-600',
    bg:        'bg-amber-50',
    border:    'border-amber-200',
    text:      'text-amber-800',
    accent:    '#d97706',
    types: [
      { key: 'agent',   label: 'Agent',   color: 'bg-blue-100 text-blue-700',    dot: 'bg-blue-500' },
      { key: 'ado',     label: 'Override',     color: 'bg-violet-100 text-violet-700', dot: 'bg-violet-500' },
      { key: 'contest', label: 'Contest', color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
    ],
  },
  {
    key:       'NRMA Insurance',
    label:     'NRMA Insurance',
    shortLabel:'NRMA',
    Icon:      NrmaIcon,
    color:     'from-red-500 to-red-700',
    cardActive:'from-red-500 via-red-600 to-rose-700',
    bg:        'bg-red-50',
    border:    'border-red-200',
    text:      'text-red-700',
    accent:    '#E5332A',
    types: [
      { key: 'standard', label: 'Commission', color: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
    ],
  },
  {
    key:       'QBE',
    label:     'QBE Insurance',
    shortLabel:'QBE',
    Icon:      QbeIcon,
    color:     'from-blue-700 to-blue-900',
    cardActive:'from-blue-700 via-blue-800 to-indigo-900',
    bg:        'bg-blue-50',
    border:    'border-blue-200',
    text:      'text-blue-800',
    accent:    '#003087',
    types: [
      { key: 'standard', label: 'Commission', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
    ],
  },
];

const POLICY_TYPE_LABELS = {
  health:'Health', motor_2w:'Motorcycle', motor_4w:'Car',
  gcv:'Truck', pa:'PA', life:'Life', term:'Income', other:'Other',
};

const INP = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

function fmtCur(n) {
  if (!n && n !== 0) return '$0';
  if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000)   return `$${(n / 1000).toFixed(1)}K`;
  return `$${Number(n).toLocaleString('en-AU')}`;
}
function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString('en-AU', { day:'2-digit', month:'short', year:'numeric' }) : '—';
}

/* ── Add / Edit Commission Modal ────────────────────────────────────────── */
function CommissionModal({ entry, defaultCompany, defaultType, defaultContestId, onClose, onSaved }) {
  const isEdit = !!entry;
  const folder = FOLDERS.find(f => f.key === (entry?.company || defaultCompany)) || FOLDERS[0];

  const [form, setForm] = useState({
    customerName:  entry?.customerName  || '',
    customerPhone: entry?.customerPhone || '',
    policyNumber:  entry?.policyNumber  || '',
    policyType:    entry?.policyType    || '',
    policyPremium: entry?.policyPremium || '',
    policyStart:   entry?.policyStart   ? entry.policyStart.slice(0,10) : '',
    policyEnd:     entry?.policyEnd     ? entry.policyEnd.slice(0,10)   : '',
    company:       entry?.company       || defaultCompany || 'Medibank Private',
    commissionType:entry?.commissionType|| defaultType    || 'agent',
    contestId:     entry?.contestId     || defaultContestId || null,
    agentName:     entry?.agentName     || '',
    percent:       entry?.percent       != null ? entry.percent : '',
    amount:        entry?.amount        || '',
    status:        entry?.status        || 'pending',
    paidDate:      entry?.paidDate      ? entry.paidDate.slice(0,10) : '',
    notes:         entry?.notes         || '',
  });
  const [saving, setSaving] = useState(false);
  const h = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handlePercent = e => {
    const pct = e.target.value;
    setForm(f => {
      const premium = Number(f.policyPremium) || 0;
      const auto = premium > 0 && pct !== '' ? Math.round(premium * Number(pct) / 100) : f.amount;
      return { ...f, percent: pct, amount: auto };
    });
  };
  const handleAmount = e => {
    const amt = e.target.value;
    setForm(f => {
      const premium = Number(f.policyPremium) || 0;
      const auto = premium > 0 && amt !== '' ? +((Number(amt) / premium) * 100).toFixed(2) : f.percent;
      return { ...f, amount: amt, percent: auto };
    });
  };
  const handlePremium = e => {
    const premium = e.target.value;
    setForm(f => {
      const p = Number(premium) || 0;
      const auto = p > 0 && f.percent !== '' ? Math.round(p * Number(f.percent) / 100) : f.amount;
      return { ...f, policyPremium: premium, amount: auto };
    });
  };

  const currentFolder = FOLDERS.find(f => f.key === form.company) || FOLDERS[0];

  const submit = async e => {
    e.preventDefault();
    if (!form.customerName || !form.policyNumber) return toast.error('Customer name and policy number are required');
    setSaving(true);
    try {
      if (isEdit) {
        const res = await api.put(`/commissions/${entry._id}`, {
          ...form,
          percent: form.percent !== '' ? Number(form.percent) : 0,
          amount: form.amount !== '' ? Number(form.amount) : 0,
          policyPremium: form.policyPremium ? Number(form.policyPremium) : 0,
        });
        onSaved(res.data.data);
      } else {
        await api.post('/commissions', {
          ...form,
          percent: form.percent !== '' ? Number(form.percent) : 0,
          amount: form.amount ? Number(form.amount) : 0,
          policyPremium: form.policyPremium ? Number(form.policyPremium) : 0,
          policyId:   '000000000000000000000000',
          customerId: '000000000000000000000000',
        });
        onSaved();
      }
      toast.success(isEdit ? 'Updated!' : 'Entry added!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className={`bg-gradient-to-r ${currentFolder.color} px-6 py-4 flex items-center justify-between sticky top-0 rounded-t-2xl`}>
          <div className="flex items-center gap-3">
            <currentFolder.Icon className="w-8 h-9" />
            <div>
              <h2 className="text-white font-black text-lg leading-none">{isEdit ? 'Edit' : 'Add'} Commission</h2>
              <p className="text-white/70 text-xs mt-0.5">{currentFolder.label}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-3">
          {!isEdit && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Company</label>
                <select name="company" value={form.company} onChange={h} className={INP}>
                  {FOLDERS.map(f => <option key={f.key} value={f.key}>{f.shortLabel}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Commission Type</label>
                <select name="commissionType" value={form.commissionType} onChange={h} className={INP}>
                  {currentFolder.types.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer Name *</label>
              <input name="customerName" value={form.customerName} onChange={h} required placeholder="Full name" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer Phone</label>
              <input name="customerPhone" value={form.customerPhone} onChange={h} placeholder="Mobile" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Number *</label>
              <input name="policyNumber" value={form.policyNumber} onChange={h} required placeholder="e.g. CARE-12345" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Type</label>
              <select name="policyType" value={form.policyType} onChange={h} className={INP}>
                <option value="">Select…</option>
                {Object.entries(POLICY_TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Premium ($)</label>
              <input type="number" name="policyPremium" value={form.policyPremium} onChange={handlePremium} placeholder="0" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Start</label>
              <input type="date" name="policyStart" value={form.policyStart} onChange={h} className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy End</label>
              <input type="date" name="policyEnd" value={form.policyEnd} onChange={h} className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Agent / Override Name</label>
              <input name="agentName" value={form.agentName} onChange={h} placeholder="Name" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Commission %</label>
              <div className="relative">
                <input type="number" step="0.01" min="0" max="100" name="percent" value={form.percent} onChange={handlePercent}
                  placeholder="e.g. 5" className={INP + ' pr-8'} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">%</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Commission Amount ($)</label>
              <input type="number" name="amount" value={form.amount} onChange={handleAmount} placeholder="0" className={INP} />
            </div>
            {form.policyPremium && form.percent && (
              <div className="col-span-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-xs text-blue-700">
                ${Number(form.policyPremium).toLocaleString('en-AU')} × {form.percent}% = <strong>${Number(form.amount).toLocaleString('en-AU')}</strong>
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Status</label>
              <select name="status" value={form.status} onChange={h} className={INP}>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            {form.status === 'paid' && (
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Payment Date</label>
                <input type="date" name="paidDate" value={form.paidDate} onChange={h} className={INP} />
              </div>
            )}
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
              <textarea name="notes" value={form.notes} onChange={h} rows={2} className={INP + ' resize-none'} />
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className={`flex-1 py-2.5 rounded-xl bg-gradient-to-r ${currentFolder.color} text-white text-sm font-bold disabled:opacity-60 transition-all`}>
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Contest Modal (create / edit period) ───────────────────────────────── */
function ContestModal({ contest, onClose, onSaved }) {
  const isEdit = !!contest;
  const [form, setForm] = useState({
    name:          contest?.name          || '',
    description:   contest?.description   || '',
    startDate:     contest?.startDate     ? contest.startDate.slice(0,10) : '',
    endDate:       contest?.endDate       ? contest.endDate.slice(0,10)   : '',
    targetPremium: contest?.targetPremium || '',
  });
  const [saving, setSaving] = useState(false);
  const h = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Contest name is required');
    setSaving(true);
    try {
      const payload = { ...form, targetPremium: form.targetPremium !== '' ? Number(form.targetPremium) : 0 };
    if (isEdit) await api.put(`/contests/${contest._id}`, payload);
      else        await api.post('/contests', payload);
      toast.success(isEdit ? 'Contest updated!' : 'Contest created!');
      onSaved();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <h2 className="text-white font-black text-lg">{isEdit ? 'Edit' : 'New'} Contest Period</h2>
            <p className="text-white/70 text-xs mt-0.5">Medibank Private — Sales Contest</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Contest Name *</label>
            <input name="name" value={form.name} onChange={h} required autoFocus
              placeholder="e.g. Summer Contest 2026, Q1 Competition…" className={INP} />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Description</label>
            <input name="description" value={form.description} onChange={h}
              placeholder="Optional details about this competition" className={INP} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date</label>
              <input type="date" name="startDate" value={form.startDate} onChange={h} className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">End Date</label>
              <input type="date" name="endDate" value={form.endDate} onChange={h} className={INP} />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Premium Target ($)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">$</span>
              <input type="number" name="targetPremium" value={form.targetPremium} onChange={h}
                placeholder="e.g. 500000" className={INP + ' pl-7'} min="0" />
            </div>
            <p className="text-xs text-gray-400 mt-1">Total policy premium you need to collect to win this contest</p>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-bold disabled:opacity-60">
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Contest'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Contest Entries View (entries for one contest period) ──────────────── */
function ContestEntriesView({ contest, folder, onBack, onAddEntry }) {
  const [entries, setEntries]                   = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [search, setSearch]                     = useState('');
  const [status, setStatus]                     = useState('');
  const [total, setTotal]                       = useState(0);
  const [page, setPage]                         = useState(1);
  const [totalPages, setTotalPages]             = useState(1);
  const [editEntry, setEditEntry]               = useState(null);
  const [premiumCollected, setPremiumCollected] = useState(0);
  const searchTimeout                           = useRef();
  const LIMIT = 30;

  const load = useCallback(() => {
    setLoading(true);
    const params = { company: 'Medibank Private', type: 'contest', contestId: contest._id, page, limit: LIMIT };
    if (status) params.status = status;
    if (search) params.search = search;
    // Always fetch total premium across all pages (no pagination filter)
    const allParams = { company: 'Medibank Private', type: 'contest', contestId: contest._id, limit: 9999 };
    Promise.all([
      api.get('/commissions', { params }),
      api.get('/commissions', { params: allParams }),
    ])
      .then(([paged, all]) => {
        setEntries(paged.data.data || []);
        setTotal(paged.data.total || 0);
        setTotalPages(paged.data.pages || 1);
        const allEntries = all.data.data || [];
        setPremiumCollected(allEntries.reduce((s, e) => s + (e.policyPremium || 0), 0));
      })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [contest._id, page, status, search]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(load, search ? 350 : 0);
    return () => clearTimeout(searchTimeout.current);
  }, [load, search]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this entry?')) return;
    try { await api.delete(`/commissions/${id}`); toast.success('Deleted'); load(); }
    catch { toast.error('Delete failed'); }
  };

  const pendingTotal       = entries.filter(e => e.status === 'pending').reduce((s, e) => s + (e.amount || 0), 0);
  const paidTotal          = entries.filter(e => e.status === 'paid').reduce((s, e) => s + (e.amount || 0), 0);
  const premiumOnPage      = entries.reduce((s, e) => s + (e.policyPremium || 0), 0);
  const isActive           = contest.status === 'active';
  const targetPremium      = contest.targetPremium || 0;

  return (
    <div className="space-y-4">
      {/* Back + contest header */}
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1a2d70] font-semibold transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7"/>
          </svg>
          All Contests
        </button>
        <div className="w-px h-5 bg-gray-200"></div>
        <div className="flex-1 flex items-center gap-3">
          <div>
            <span className="font-black text-[#1a2d70] text-base">{contest.name}</span>
            {(contest.startDate || contest.endDate) && (
              <span className="ml-2 text-xs text-gray-400">{fmtDate(contest.startDate)} → {fmtDate(contest.endDate)}</span>
            )}
          </div>
          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${isActive ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-500'}`}>
            {isActive ? 'Active' : 'Completed'}
          </span>
        </div>
        {/* Stats chips */}
        <div className="flex gap-2 text-xs">
          <span className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-1 text-amber-700 font-semibold">Pending: {fmtCur(pendingTotal)}</span>
          <span className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1 text-emerald-700 font-semibold">Paid: {fmtCur(paidTotal)}</span>
        </div>
      </div>

      {/* Target premium progress banner */}
      {targetPremium > 0 && (() => {
        const pct       = Math.min(100, Math.round((premiumCollected / targetPremium) * 100));
        const remaining = Math.max(0, targetPremium - premiumCollected);
        const done      = premiumCollected >= targetPremium;
        const urgency   = !done && pct >= 80 ? 'high' : !done && pct >= 50 ? 'mid' : 'low';
        return (
          <div className={`rounded-xl border-2 p-4 ${done ? 'border-emerald-300 bg-emerald-50' : urgency === 'high' ? 'border-orange-300 bg-orange-50' : 'border-amber-200 bg-amber-50'}`}>
            <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-0.5">Premium Target</div>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className={`text-2xl font-black ${done ? 'text-emerald-700' : 'text-[#1a2d70]'}`}>{fmtCur(premiumCollected)}</span>
                  <span className="text-gray-400 text-sm">/ {fmtCur(targetPremium)}</span>
                  {done && <span className="text-emerald-600 text-sm font-bold">🎉 Target achieved!</span>}
                </div>
              </div>
              <div className="text-right">
                {done ? (
                  <div className="text-emerald-600 font-black text-lg">100%</div>
                ) : (
                  <>
                    <div className={`text-2xl font-black ${urgency === 'high' ? 'text-red-600' : 'text-orange-700'}`}>{fmtCur(remaining)}</div>
                    <div className="text-xs text-gray-500 font-semibold">remaining to hit target</div>
                  </>
                )}
              </div>
            </div>
            {/* Progress bar */}
            <div className="w-full h-3 rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${done ? 'bg-emerald-500' : urgency === 'high' ? 'bg-orange-500' : 'bg-amber-400'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1.5">
              <span>{pct}% complete · {total} policies</span>
              <span>Target: {fmtCur(targetPremium)}</span>
            </div>
          </div>
        );
      })()}

      {/* Filters */}
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z"/>
          </svg>
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search customer, policy #, agent…"
            className="pl-9 pr-8 py-2 rounded-lg border border-gray-200 text-sm w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-300/50 focus:border-orange-400" />
          {search && <button onClick={() => { setSearch(''); setPage(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-lg leading-none">×</button>}
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
        </select>
        <button onClick={() => onAddEntry('Medibank Private', 'contest', contest._id)}
          className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg font-semibold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:opacity-90 shadow-sm">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4"/>
          </svg>
          Add Entry
        </button>
        <div className="ml-auto text-xs text-gray-500">{total} entries</div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100" style={{ background: 'rgba(251,146,60,0.07)' }}>
                {['Customer','Policy Details','Agent / Override','Amount','Status','Notes','Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-bold text-orange-800 text-xs uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse border-b border-gray-50">
                    {Array.from({ length: 7 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded"></div></td>)}
                  </tr>
                ))
              ) : entries.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">
                  <div className="text-3xl mb-2">🏆</div>
                  <p className="font-semibold text-sm">No entries in this contest yet</p>
                  {isActive && <button onClick={() => onAddEntry('Medibank Private', 'contest', contest._id)}
                    className="mt-3 text-xs px-4 py-2 rounded-lg font-semibold text-white bg-gradient-to-r from-orange-500 to-amber-500">
                    + Add Entry
                  </button>}
                </td></tr>
              ) : entries.map(entry => (
                <tr key={entry._id} className="border-b border-gray-50 hover:bg-orange-50/30 transition-colors group">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-gray-800 text-sm">{entry.customerName || '—'}</div>
                    {entry.customerPhone && <div className="text-xs text-gray-400">{entry.customerPhone}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-mono text-xs font-semibold text-gray-700">{entry.policyNumber}</div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {POLICY_TYPE_LABELS[entry.policyType] || entry.policyType || '—'}
                      {entry.policyPremium > 0 && ` · $${Number(entry.policyPremium).toLocaleString('en-AU')}`}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-sm text-gray-700">{entry.agentName || <span className="text-gray-300 italic text-xs">—</span>}</td>
                  <td className="px-3 py-3">
                    <span className={`font-black text-sm ${entry.amount > 0 ? 'text-orange-700' : 'text-gray-300'}`}>
                      {entry.amount > 0 ? `$${Number(entry.amount).toLocaleString('en-AU')}` : '—'}
                    </span>
                    {entry.percent > 0 && <div className="text-xs text-gray-400 mt-0.5">{entry.percent}%</div>}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${entry.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {entry.status === 'paid' ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-3 py-3 max-w-[120px]"><span className="text-xs text-gray-500 truncate block">{entry.notes || ''}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditEntry(entry)} className="text-xs text-orange-700 border border-orange-200 px-2.5 py-1.5 rounded-lg hover:bg-orange-50 font-semibold">Edit</button>
                      <button onClick={() => handleDelete(entry._id)} className="text-xs text-red-400 hover:text-red-600 px-2 py-1.5">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && entries.length > 0 && totalPages > 1 && (
          <div className="flex justify-end gap-2 px-4 py-3 border-t border-gray-100 bg-gray-50">
            <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
              className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40">Prev</button>
            <span className="text-xs text-gray-500 self-center">Page {page} / {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages}
              className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40">Next</button>
          </div>
        )}
      </div>

      {editEntry && (
        <CommissionModal
          entry={editEntry}
          onClose={() => setEditEntry(null)}
          onSaved={updated => { setEntries(prev => prev.map(e => e._id === updated._id ? updated : e)); setEditEntry(null); }}
        />
      )}
    </div>
  );
}

/* ── Contest Period Panel (list of competition rounds) ──────────────────── */
function ContestPanel({ folder, onAddEntry }) {
  const [contests, setContests]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [openContest, setOpenContest] = useState(null);
  const [showNew, setShowNew]         = useState(false);
  const [editing, setEditing]         = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/contests')
      .then(r => setContests(r.data.data || []))
      .catch(() => toast.error('Failed to load contests'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const markComplete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Mark this contest as completed?')) return;
    try { await api.put(`/contests/${id}`, { status: 'completed' }); toast.success('Marked complete'); load(); }
    catch { toast.error('Failed'); }
  };

  const deleteContest = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this contest? Commission entries will remain.')) return;
    try { await api.delete(`/contests/${id}`); toast.success('Deleted'); load(); }
    catch { toast.error('Failed'); }
  };

  if (openContest) {
    const refreshed = contests.find(c => c._id === openContest._id) || openContest;
    return (
      <ContestEntriesView
        contest={refreshed}
        folder={folder}
        onBack={() => setOpenContest(null)}
        onAddEntry={onAddEntry}
      />
    );
  }

  const active    = contests.filter(c => c.status === 'active');
  const completed = contests.filter(c => c.status === 'completed');

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-black text-[#1a2d70] text-base">Contest Periods</h3>
          <p className="text-xs text-gray-400 mt-0.5">Each competition round is tracked as a separate folder</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg font-semibold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:opacity-90 shadow-sm transition-all">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4"/>
          </svg>
          New Contest
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1,2,3].map(i => <div key={i} className="h-36 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      ) : contests.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>
            </svg>
          </div>
          <p className="font-bold text-gray-600">No contest periods yet</p>
          <p className="text-xs text-gray-400 mt-1 mb-4">Create your first competition round to start tracking entries</p>
          <button onClick={() => setShowNew(true)}
            className="text-sm px-5 py-2.5 rounded-xl font-semibold text-white bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm">
            Create First Contest
          </button>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-orange-600 mb-2">Active Competitions</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {active.map(c => (
                  <ContestCard key={c._id} contest={c}
                    onOpen={() => setOpenContest(c)}
                    onEdit={e => { e.stopPropagation(); setEditing(c); }}
                    onMarkComplete={e => markComplete(c._id, e)}
                    onDelete={e => deleteContest(c._id, e)}
                  />
                ))}
              </div>
            </div>
          )}
          {completed.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Completed</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {completed.map(c => (
                  <ContestCard key={c._id} contest={c}
                    onOpen={() => setOpenContest(c)}
                    onEdit={e => { e.stopPropagation(); setEditing(c); }}
                    onMarkComplete={e => markComplete(c._id, e)}
                    onDelete={e => deleteContest(c._id, e)}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {showNew  && <ContestModal onClose={() => setShowNew(false)} onSaved={() => { setShowNew(false); load(); }} />}
      {editing  && <ContestModal contest={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

/* ── Contest Card ───────────────────────────────────────────────────────── */
function ContestCard({ contest, onOpen, onEdit, onMarkComplete, onDelete }) {
  const s        = contest.stats || {};
  const isActive = contest.status === 'active';

  return (
    <div onClick={onOpen}
      className={`rounded-2xl border-2 p-4 cursor-pointer hover:shadow-lg transition-all duration-200 relative overflow-hidden group ${
        isActive
          ? 'border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 hover:border-orange-300'
          : 'border-gray-100 bg-white hover:border-gray-200'
      }`}>
      {/* Decorative */}
      {isActive && <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-orange-200/30 pointer-events-none" />}

      {/* Status + actions */}
      <div className="flex items-start justify-between mb-2.5">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-orange-200 text-orange-800' : 'bg-gray-100 text-gray-500'}`}>
          {isActive ? 'ACTIVE' : 'DONE'}
        </span>
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} className="p-1 rounded hover:bg-black/5 text-gray-400 hover:text-gray-700">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
            </svg>
          </button>
          {isActive && (
            <button onClick={onMarkComplete} className="p-1 rounded hover:bg-emerald-50 text-gray-400 hover:text-emerald-600" title="Mark Complete">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
              </svg>
            </button>
          )}
          <button onClick={onDelete} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Name */}
      <div className={`font-black text-sm leading-tight ${isActive ? 'text-orange-900' : 'text-gray-700'}`}>{contest.name}</div>
      {contest.description && <div className="text-xs text-gray-400 mt-0.5 truncate">{contest.description}</div>}
      {(contest.startDate || contest.endDate) && (
        <div className="text-[10px] text-gray-400 mt-1">{fmtDate(contest.startDate)} → {fmtDate(contest.endDate)}</div>
      )}

      {/* Stats */}
      <div className={`text-lg font-black mt-2 ${isActive ? 'text-orange-800' : 'text-[#1a2d70]'}`}>{fmtCur(s.total || 0)}</div>
      <div className="flex gap-2 mt-0.5 text-[10px] text-gray-400">
        <span>{s.count || 0} entries</span>
        {s.pending > 0 && <span className="text-amber-600">{fmtCur(s.pending)} pending</span>}
        {s.paid    > 0 && <span className="text-emerald-600">{fmtCur(s.paid)} paid</span>}
      </div>

      {/* Premium target progress */}
      {contest.targetPremium > 0 && (() => {
        const collected = s.premiumCollected || 0;
        const target    = contest.targetPremium;
        const pct       = Math.min(100, Math.round((collected / target) * 100));
        const remaining = Math.max(0, target - collected);
        const done      = collected >= target;
        return (
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className={isActive ? 'text-orange-700/80 font-semibold' : 'text-gray-500'}>
                {done ? '🎉 Target Hit!' : `${pct}% of target`}
              </span>
              {!done && (
                <span className={`font-bold ${isActive ? 'text-red-600' : 'text-red-400'}`}>
                  {fmtCur(remaining)} left
                </span>
              )}
            </div>
            <div className="w-full h-1.5 rounded-full bg-black/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${done ? 'bg-emerald-400' : isActive ? 'bg-orange-500' : 'bg-[#1a2d70]'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className={`text-[10px] mt-0.5 ${isActive ? 'text-orange-700/60' : 'text-gray-400'}`}>
              {fmtCur(collected)} / {fmtCur(target)} premium
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/* ── Commission Row ─────────────────────────────────────────────────────── */
function CommissionRow({ entry, folder, onEdit, onDelete }) {
  const typeInfo = folder.types.find(t => t.key === entry.commissionType) || folder.types[0];

  return (
    <tr className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors group">
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-800 text-sm">{entry.customerName || '—'}</div>
        {entry.customerPhone && <div className="text-xs text-gray-400">{entry.customerPhone}</div>}
      </td>
      <td className="px-3 py-3">
        <div className="font-mono text-xs font-semibold text-gray-700">{entry.policyNumber}</div>
        <div className="text-xs text-gray-400 mt-0.5">
          {POLICY_TYPE_LABELS[entry.policyType] || entry.policyType || '—'}
          {entry.policyPremium > 0 && ` · $${Number(entry.policyPremium).toLocaleString('en-AU')}`}
        </div>
        {(entry.policyStart || entry.policyEnd) && (
          <div className="text-xs text-gray-400">{fmtDate(entry.policyStart)} → {fmtDate(entry.policyEnd)}</div>
        )}
      </td>
      <td className="px-3 py-3">
        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${typeInfo.color}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${typeInfo.dot}`}></span>
          {typeInfo.label}
        </span>
      </td>
      <td className="px-3 py-3">
        <span className="text-sm text-gray-700">{entry.agentName || <span className="text-gray-300 italic text-xs">—</span>}</span>
      </td>
      <td className="px-3 py-3">
        <span className={`font-black text-sm ${entry.amount > 0 ? 'text-[#1a2d70]' : 'text-gray-300'}`}>
          {entry.amount > 0 ? `$${Number(entry.amount).toLocaleString('en-AU')}` : '—'}
        </span>
        {entry.percent > 0 && (
          <div className="text-xs text-gray-400 mt-0.5">{entry.percent}%</div>
        )}
      </td>
      <td className="px-3 py-3">
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${entry.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
          {entry.status === 'paid' ? 'Paid' : 'Pending'}
        </span>
        {entry.status === 'paid' && entry.paidDate && (
          <div className="text-xs text-gray-400 mt-0.5">{fmtDate(entry.paidDate)}</div>
        )}
      </td>
      <td className="px-3 py-3 max-w-[120px]">
        <span className="text-xs text-gray-500 truncate block">{entry.notes || ''}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(entry)}
            className="text-xs text-[#1a2d70] border border-[#1a2d70]/20 px-3 py-1.5 rounded-lg hover:bg-[#1a2d70]/5 font-semibold">
            Edit
          </button>
          <button onClick={() => onDelete(entry._id)}
            className="text-xs text-red-400 hover:text-red-600 px-2 py-1.5">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ── Company Folder Panel ───────────────────────────────────────────────── */
function FolderPanel({ folder, stats, onAddEntry }) {
  const [activeType, setActiveType] = useState('all');
  const [search, setSearch]         = useState('');
  const [status, setStatus]         = useState('');
  const [entries, setEntries]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editEntry, setEditEntry]   = useState(null);
  const searchTimeout               = useRef();
  const LIMIT = 30;

  const companyStats = stats?.byCompany?.find(c => c._id === folder.key) || {};

  const fetch = useCallback(() => {
    setLoading(true);
    const params = { company: folder.key, page, limit: LIMIT };
    if (activeType !== 'all') params.type = activeType;
    if (status)  params.status = status;
    if (search)  params.search = search;
    api.get('/commissions', { params })
      .then(r => {
        setEntries(r.data.data || []);
        setTotal(r.data.total || 0);
        setTotalPages(r.data.pages || 1);
      })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [folder.key, activeType, status, search, page]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(fetch, search ? 350 : 0);
    return () => clearTimeout(searchTimeout.current);
  }, [fetch, search]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this commission entry?')) return;
    try {
      await api.delete(`/commissions/${id}`);
      toast.success('Deleted');
      fetch();
    } catch { toast.error('Delete failed'); }
  };

  const handleEditSaved = (updated) => {
    setEntries(prev => prev.map(e => e._id === updated._id ? updated : e));
    setEditEntry(null);
  };

  const typeTabs = [{ key: 'all', label: 'All' }, ...folder.types];

  const typeCounts = {};
  folder.types.forEach(t => { typeCounts[t.key] = entries.filter(e => e.commissionType === t.key).length; });

  const pendingTotal = entries.filter(e => e.status === 'pending').reduce((s, e) => s + (e.amount || 0), 0);
  const paidTotal    = entries.filter(e => e.status === 'paid').reduce((s, e) => s + (e.amount || 0), 0);

  const isContestView = folder.key === 'Medibank Private' && activeType === 'contest';

  return (
    <div className="space-y-4">
      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Entries',    className: 'text-[#1a2d70]',  val: total,                        isNum: true },
          { label: 'Pending',          className: 'text-amber-600',  val: fmtCur(companyStats.pending || 0) },
          { label: 'Paid',             className: 'text-emerald-600',val: fmtCur(companyStats.paid    || 0) },
          { label: 'Total Commission', className: 'text-[#1a2d70]',  val: fmtCur(companyStats.total   || 0) },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <div className={`text-2xl font-black ${s.className}`}>{s.isNum ? total : s.val}</div>
            <div className="text-xs text-gray-500 font-medium mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Type tabs — always visible */}
      {folder.types.length > 1 && (
        <div className={`rounded-xl border ${folder.border} ${folder.bg} px-4 py-3`}>
          <div className="flex flex-wrap gap-2">
            {typeTabs.map(t => (
              <button key={t.key} onClick={() => { setActiveType(t.key); setPage(1); }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeType === t.key
                    ? `bg-gradient-to-r ${folder.color} text-white shadow-sm`
                    : 'bg-white/80 text-gray-600 hover:bg-white border border-gray-200'
                }`}>
                {t.label}
                {t.key !== 'all' && (
                  <span className={`ml-1.5 ${activeType === t.key ? 'text-white/70' : 'text-gray-400'}`}>
                    {typeCounts[t.key] || 0}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Contest sub-folder view */}
      {isContestView && (
        <ContestPanel folder={folder} onAddEntry={onAddEntry} />
      )}

      {/* Filters + Table — only shown for non-contest tabs */}
      {!isContestView && (
        <>
          <div className={`rounded-xl border ${folder.border} ${folder.bg} p-4`}>
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z"/>
                </svg>
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Search customer, policy #, agent…"
                  className="pl-9 pr-8 py-2 rounded-lg border border-gray-200 text-sm w-full bg-white focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]" />
                {search && (
                  <button onClick={() => { setSearch(''); setPage(1); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-lg leading-none">×</button>
                )}
              </div>
              <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]">
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </select>
              <button onClick={() => onAddEntry(folder.key, activeType !== 'all' ? activeType : folder.types[0].key, null)}
                className={`flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg font-semibold text-white bg-gradient-to-r ${folder.color} hover:opacity-90 transition-all shadow-sm`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4"/>
                </svg>
                Add Entry
              </button>
              <div className="ml-auto text-xs text-gray-500">{total} entries</div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100" style={{ background: 'rgba(26,45,112,0.04)' }}>
                    <th className="text-left px-4 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Customer</th>
                    <th className="text-left px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Policy Details</th>
                    <th className="text-left px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Type</th>
                    <th className="text-left px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider whitespace-nowrap">Agent / Override</th>
                    <th className="text-left px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Amount</th>
                    <th className="text-left px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Status</th>
                    <th className="text-left px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Notes</th>
                    <th className="text-left px-4 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="animate-pulse border-b border-gray-50">
                        {Array.from({ length: 8 }).map((_, j) => (
                          <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded"></div></td>
                        ))}
                      </tr>
                    ))
                  ) : entries.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-14">
                        <folder.Icon className="w-12 h-14 mx-auto opacity-30 mb-3" />
                        <p className="font-semibold text-gray-500 text-sm">No commission entries for {folder.label}</p>
                        <p className="text-xs text-gray-400 mt-1">Entries auto-appear when a policy is added or renewed</p>
                        <button onClick={() => onAddEntry(folder.key, folder.types[0].key, null)}
                          className={`mt-3 text-xs px-4 py-2 rounded-lg font-semibold text-white bg-gradient-to-r ${folder.color}`}>
                          + Add manually
                        </button>
                      </td>
                    </tr>
                  ) : entries.map(entry => (
                    <CommissionRow
                      key={entry._id}
                      entry={entry}
                      folder={folder}
                      onEdit={setEditEntry}
                      onDelete={handleDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {!loading && entries.length > 0 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50 flex-wrap gap-2">
                <div className="flex gap-4 text-xs">
                  <span className="text-amber-700 font-semibold">Pending: {fmtCur(pendingTotal)}</span>
                  <span className="text-emerald-700 font-semibold">Paid: {fmtCur(paidTotal)}</span>
                </div>
                {totalPages > 1 && (
                  <div className="flex gap-2">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                      className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed">Prev</button>
                    <span className="text-xs text-gray-500 self-center">Page {page} / {totalPages}</span>
                    <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                      className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed">Next</button>
                  </div>
                )}
              </div>
            )}
          </div>

          {editEntry && (
            <CommissionModal
              entry={editEntry}
              onClose={() => setEditEntry(null)}
              onSaved={handleEditSaved}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ── Main Page ──────────────────────────────────────────────────────────── */
export default function CommissionPage() {
  const [activeFolder, setActiveFolder] = useState('Medibank Private');
  const [stats, setStats]               = useState(null);
  const [modal, setModal]               = useState(null);

  const fetchStats = useCallback(() => {
    api.get('/commissions/stats').then(r => setStats(r.data.data)).catch(() => {});
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const folder = FOLDERS.find(f => f.key === activeFolder);

  const overallPending = stats?.totalPending || 0;
  const overallPaid    = stats?.totalPaid    || 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-[#1a2d70]">Commission</h1>
          <p className="text-gray-500 text-sm mt-0.5">Medibank Private &middot; NRMA Insurance &middot; QBE</p>
        </div>
        <div className="flex gap-3 text-sm">
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
            <span className="text-amber-600 font-medium text-xs">Pending</span>
            <div className="text-amber-800 font-black text-sm">{fmtCur(overallPending)}</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">
            <span className="text-emerald-600 font-medium text-xs">Paid</span>
            <div className="text-emerald-800 font-black text-sm">{fmtCur(overallPaid)}</div>
          </div>
        </div>
      </div>

      {/* Company Folder Cards */}
      <div className="grid grid-cols-3 gap-4">
        {FOLDERS.map(f => {
          const fStats = stats?.byCompany?.find(c => c._id === f.key) || {};
          const isActive = activeFolder === f.key;
          return (
            <button key={f.key} onClick={() => setActiveFolder(f.key)}
              className={`rounded-2xl p-5 text-left transition-all duration-200 border-2 relative overflow-hidden ${
                isActive
                  ? `border-transparent shadow-xl bg-gradient-to-br ${f.cardActive}`
                  : `border-gray-100 bg-white hover:border-gray-200 hover:shadow-md shadow-sm`
              }`}>

              {/* Decorative circle */}
              {isActive && (
                <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
              )}

              {/* Icon + active badge */}
              <div className="flex items-start justify-between mb-3 relative">
                <f.Icon className="w-11 h-[3.25rem]" />
                {isActive && (
                  <span className="text-white/80 text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full tracking-wide">OPEN</span>
                )}
              </div>

              {/* Name */}
              <div className={`font-black text-sm leading-tight ${isActive ? 'text-white' : 'text-[#1a2d70]'}`}>
                {f.shortLabel}
              </div>
              {!isActive && (
                <div className="text-gray-400 text-[10px] font-medium mt-0.5">{f.label}</div>
              )}

              {/* Total */}
              <div className={`text-xl font-black mt-2 ${isActive ? 'text-white' : 'text-[#1a2d70]'}`}>
                {fmtCur(fStats.total || 0)}
              </div>

              {/* Split */}
              <div className={`text-xs mt-1 flex gap-3 ${isActive ? 'text-white/70' : 'text-gray-400'}`}>
                <span>{fmtCur(fStats.pending || 0)} pending</span>
                <span>{fmtCur(fStats.paid || 0)} paid</span>
              </div>

              {/* Type badges */}
              {f.types.length > 1 && (
                <div className="mt-2.5 flex gap-1 flex-wrap">
                  {f.types.map(t => (
                    <span key={t.key} className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${isActive ? 'bg-white/20 text-white' : t.color}`}>
                      {t.label}
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Folder Content */}
      {folder && (
        <FolderPanel
          key={activeFolder}
          folder={folder}
          stats={stats}
          onAddEntry={(company, type, contestId) => setModal({ company, type, contestId: contestId || null })}
        />
      )}

      {modal && (
        <CommissionModal
          defaultCompany={modal.company}
          defaultType={modal.type}
          defaultContestId={modal.contestId}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchStats(); }}
        />
      )}
    </div>
  );
}
