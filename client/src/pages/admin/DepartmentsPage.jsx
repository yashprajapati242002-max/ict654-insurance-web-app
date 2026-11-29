import React, { useState, useEffect, useCallback, useRef } from 'react';
import { COMPANIES } from '../../utils/helpers';
import api from '../../utils/api';
import toast from 'react-hot-toast';


const POLICY_TYPES = ['health','motor_2w','motor_4w','gcv','pa','life','term','other'];
const POLICY_TYPE_LABELS = {
  health:'Private Health', motor_2w:'Motorcycle', motor_4w:'Car',
  gcv:'Truck & Commercial', pa:'Personal Accident', life:'Life', term:'Income', other:'SME / Other',
};

const STATUS_COLORS = {
  active:    'bg-emerald-100 text-emerald-700',
  expired:   'bg-red-100 text-red-600',
  renewed:   'bg-blue-100 text-blue-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

const DEPT_TABS = [
  { key: 'health', label: 'Hospital & Extras',       icon: '🏥', types: ['health'],                   color: 'from-emerald-500 to-teal-500' },
  { key: 'motor',  label: 'Motor',           icon: '🚗', types: ['motor_2w','motor_4w','gcv'], color: 'from-blue-500 to-indigo-500' },
  { key: 'pa',     label: 'PA',              icon: '🛡️', types: ['pa'],                        color: 'from-orange-500 to-amber-500' },
  { key: 'life',   label: 'Life & Income',     icon: '❤️', types: ['life','term'],               color: 'from-rose-500 to-pink-500' },
  { key: 'other',  label: 'SME / Fire / Other', icon: '🏢', types: ['other'],                  color: 'from-violet-500 to-purple-500' },
];

const MOTOR_SUBTABS = [
  { key: 'all',      label: 'All Motor',        types: ['motor_2w','motor_4w','gcv'] },
  { key: 'motor_2w', label: 'Motorcycle',         types: ['motor_2w'] },
  { key: 'motor_4w', label: 'Car',         types: ['motor_4w'] },
  { key: 'gcv',      label: 'Truck & Commercial',  types: ['gcv'] },
];

function formatCurrency(n) {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000)   return `$${(n / 1000).toFixed(1)}K`;
  return `$${n || 0}`;
}
function formatDate(d) {
  return d ? new Date(d).toLocaleDateString('en-AU', { day:'2-digit', month:'short', year:'numeric' }) : '—';
}

const INP = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

function DeptStatBar({ label, count, premium, total, color }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="w-28 text-gray-600 font-medium truncate">{label}</div>
      <div className="flex-1 bg-gray-100 rounded-full h-2">
        <div className={`h-2 rounded-full bg-gradient-to-r ${color}`} style={{ width: `${pct}%` }}></div>
      </div>
      <div className="w-10 text-right text-gray-700 font-semibold">{count}</div>
      <div className="w-16 text-right text-gray-400 text-xs">{formatCurrency(premium)}</div>
    </div>
  );
}

/* ── Add Policy Modal ───────────────────────────────────────────────────── */
function AddPolicyModal({ defaultType, onClose, onSuccess }) {
  const [custSearch, setCustSearch]     = useState('');
  const [custResults, setCustResults]   = useState([]);
  const [selectedCust, setSelectedCust] = useState(null);
  const [form, setForm] = useState({
    type: defaultType || '', company: '', policyNumber: '', premium: '',
    startDate: '', endDate: '', sumInsured: '', vehicleNumber: '', agentName: '', notes: '',
  });
  const [saving, setSaving] = useState(false);
  const searchRef = useRef();

  useEffect(() => {
    if (!custSearch.trim()) { setCustResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const r = await api.get('/customers', { params: { search: custSearch, limit: 6 } });
        setCustResults(r.data.data || []);
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [custSearch]);

  const submit = async e => {
    e.preventDefault();
    if (!selectedCust) return toast.error('Select a customer first');
    if (!form.type || !form.company || !form.policyNumber || !form.premium)
      return toast.error('Type, company, policy number and premium are required');
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries({ ...form, customerId: selectedCust._id }).forEach(([k, v]) => {
        if (v !== '' && v != null) fd.append(k, v);
      });
      await api.post('/policies', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Policy added!');
      onSuccess();
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add policy'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between sticky top-0">
          <h2 className="text-white font-black text-lg">New Policy</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          {/* Customer */}
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer *</label>
            {selectedCust ? (
              <div className="flex items-center justify-between bg-[#1a2d70]/8 rounded-lg px-3 py-2.5">
                <div>
                  <p className="font-bold text-[#1a2d70] text-sm">{selectedCust.name}</p>
                  <p className="text-xs text-gray-500">{selectedCust.phone}{selectedCust.groupCode ? ` · ${selectedCust.groupCode}` : ''}</p>
                </div>
                <button type="button" onClick={() => setSelectedCust(null)} className="text-xs text-gray-400 hover:text-red-500 ml-2">Change</button>
              </div>
            ) : (
              <div className="relative">
                <input ref={searchRef} value={custSearch} onChange={e => setCustSearch(e.target.value)}
                  placeholder="Type name or phone to search customer…" className={INP} autoFocus />
                {custResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-gray-200 z-10 overflow-hidden">
                    {custResults.map(c => (
                      <button key={c._id} type="button" onClick={() => { setSelectedCust(c); setCustSearch(''); setCustResults([]); }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#1a2d70]/5 transition-colors border-b border-gray-50 last:border-0">
                        <p className="font-semibold text-sm text-[#1a2d70]">{c.name}</p>
                        <p className="text-xs text-gray-500">{c.phone}{c.groupCode ? ` · ${c.groupCode}` : ''}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Type *</label>
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} required className={INP}>
                <option value="">Select…</option>
                {POLICY_TYPES.map(t => <option key={t} value={t}>{POLICY_TYPE_LABELS[t]}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Company *</label>
              <select value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} required className={INP}>
                <option value="">Select…</option>
                {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Number *</label>
              <input value={form.policyNumber} onChange={e => setForm(f => ({ ...f, policyNumber: e.target.value }))} required placeholder="e.g. MPL-HLTH-12345" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Premium ($) *</label>
              <input type="number" value={form.premium} onChange={e => setForm(f => ({ ...f, premium: e.target.value }))} required placeholder="Annual premium" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Sum Insured ($)</label>
              <input type="number" value={form.sumInsured} onChange={e => setForm(f => ({ ...f, sumInsured: e.target.value }))} placeholder="Coverage amount" className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date *</label>
              <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} required className={INP} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">End Date *</label>
              <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} required className={INP} />
            </div>
            {['motor_2w','motor_4w','gcv'].includes(form.type) && (
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Vehicle Number</label>
                <input value={form.vehicleNumber} onChange={e => setForm(f => ({ ...f, vehicleNumber: e.target.value.toUpperCase() }))} placeholder="e.g. GJ01AB1234" className={INP + ' font-mono uppercase'} />
              </div>
            )}
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Agent Name</label>
              <input value={form.agentName} onChange={e => setForm(f => ({ ...f, agentName: e.target.value }))} placeholder="Agent or broker name" className={INP} />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
              <textarea rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any remarks…" className={INP + ' resize-none'} />
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving || !selectedCust} className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] hover:bg-[#3b9bd5] text-white text-sm font-bold disabled:opacity-60 transition-colors">
              {saving ? 'Saving…' : 'Add Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Renew Policy Modal ─────────────────────────────────────────────────── */
function RenewPolicyModal({ policyId, onClose, onSuccess }) {
  const [old, setOld]   = useState(null);
  const [form, setForm] = useState({ policyNumber:'', company:'', premium:'', startDate:'', endDate:'', agentName:'', notes:'' });
  const [saving, setSaving] = useState(false);
  const h = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  useEffect(() => {
    api.get(`/policies/${policyId}`)
      .then(r => {
        const p = r.data.data;
        setOld(p);
        const oldEnd = p.endDate ? new Date(p.endDate) : new Date();
        const newEnd = new Date(oldEnd);
        newEnd.setFullYear(newEnd.getFullYear() + 1);
        setForm({
          policyNumber: '',
          company:      p.company    || '',
          premium:      p.premium    || '',
          startDate:    oldEnd.toISOString().slice(0, 10),
          endDate:      newEnd.toISOString().slice(0, 10),
          agentName:    p.agentName  || '',
          notes:        '',
        });
      })
      .catch(() => toast.error('Failed to load policy'));
  }, [policyId]);

  const submit = async e => {
    e.preventDefault();
    if (!form.policyNumber) return toast.error('New policy number is required');
    setSaving(true);
    try {
      await api.post(`/policies/${policyId}/renew-new`, {
        ...form,
        premium: form.premium ? Number(form.premium) : undefined,
      });
      toast.success('Policy renewed! Commission entries created automatically.');
      onSuccess();
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to renew'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4 flex items-center justify-between sticky top-0 rounded-t-2xl">
          <div>
            <h2 className="text-white font-black text-lg">Renew Policy</h2>
            <p className="text-white/70 text-xs mt-0.5">Creates a new policy and auto-adds commission</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>

        {!old ? (
          <div className="p-12 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-4">
            {/* Old policy summary */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Existing Policy</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#1a2d70] text-sm">{old.customerId?.name || '—'}</p>
                  <p className="text-xs text-gray-500 font-mono mt-0.5">{old.policyNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-700">{old.company}</p>
                  <p className="text-xs text-gray-400">{formatDate(old.startDate)} → {formatDate(old.endDate)}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-400">
              <div className="flex-1 border-t border-dashed border-gray-200"></div>
              <span className="font-semibold">NEW POLICY DETAILS</span>
              <div className="flex-1 border-t border-dashed border-gray-200"></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">New Policy Number *</label>
                <input name="policyNumber" value={form.policyNumber} onChange={h} required placeholder="Enter new policy number" className={INP} autoFocus />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Company</label>
                <select name="company" value={form.company} onChange={h} className={INP}>
                  <option value="">Select…</option>
                  {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">New Premium ($)</label>
                <input type="number" name="premium" value={form.premium} onChange={h} placeholder="Annual premium" className={INP} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date</label>
                <input type="date" name="startDate" value={form.startDate} onChange={h} className={INP} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">End Date</label>
                <input type="date" name="endDate" value={form.endDate} onChange={h} className={INP} />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Agent Name</label>
                <input name="agentName" value={form.agentName} onChange={h} placeholder="Agent or broker" className={INP} />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
                <textarea name="notes" value={form.notes} onChange={h} rows={2} className={INP + ' resize-none'} />
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs text-emerald-700">
              Commission entries will be auto-created if the company is <strong>Medibank Private</strong>, <strong>NRMA Insurance</strong>, or <strong>QBE</strong>.
            </div>

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-bold disabled:opacity-60 transition-all">
                {saving ? 'Renewing…' : 'Renew Policy'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ── Edit Policy Modal ──────────────────────────────────────────────────── */
function EditPolicyModal({ policyId, onClose, onSuccess }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const h = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  useEffect(() => {
    api.get(`/policies/${policyId}`)
      .then(r => {
        const p = r.data.data;
        setForm({
          type:          p.type || '',
          company:       p.company || '',
          policyNumber:  p.policyNumber || '',
          premium:       p.premium || '',
          sumInsured:    p.sumInsured || '',
          startDate:     p.startDate ? p.startDate.slice(0, 10) : '',
          endDate:       p.endDate   ? p.endDate.slice(0, 10)   : '',
          vehicleNumber: p.vehicleNumber || '',
          agentName:     p.agentName || '',
          status:        p.status || 'active',
          notes:         p.notes || '',
        });
      })
      .catch(() => toast.error('Failed to load policy'));
  }, [policyId]);

  const submit = async e => {
    e.preventDefault();
    if (!form.policyNumber || !form.premium) return toast.error('Policy number and premium are required');
    setSaving(true);
    try {
      await api.put(`/policies/${policyId}`, form);
      toast.success('Policy updated!');
      onSuccess();
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between sticky top-0">
          <h2 className="text-white font-black text-lg">Edit Policy</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        {!form ? (
          <div className="p-12 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-[#1a2d70] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Type</label>
                <select name="type" value={form.type} onChange={h} className={INP}>
                  {POLICY_TYPES.map(t => <option key={t} value={t}>{POLICY_TYPE_LABELS[t]}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Company</label>
                <select name="company" value={form.company} onChange={h} className={INP}>
                  {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Number *</label>
                <input name="policyNumber" value={form.policyNumber} onChange={h} required className={INP} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Premium ($) *</label>
                <input type="number" name="premium" value={form.premium} onChange={h} required className={INP} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Sum Insured ($)</label>
                <input type="number" name="sumInsured" value={form.sumInsured} onChange={h} className={INP} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date</label>
                <input type="date" name="startDate" value={form.startDate} onChange={h} className={INP} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">End Date</label>
                <input type="date" name="endDate" value={form.endDate} onChange={h} className={INP} />
              </div>
              {['motor_2w','motor_4w','gcv'].includes(form.type) && (
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Vehicle Number</label>
                  <input name="vehicleNumber" value={form.vehicleNumber} onChange={e => setForm(f => ({ ...f, vehicleNumber: e.target.value.toUpperCase() }))} className={INP + ' font-mono uppercase'} />
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Agent Name</label>
                <input name="agentName" value={form.agentName} onChange={h} className={INP} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Status</label>
                <select name="status" value={form.status} onChange={h} className={INP}>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="renewed">Renewed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
                <textarea name="notes" value={form.notes} onChange={h} rows={2} className={INP + ' resize-none'} />
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] hover:bg-[#3b9bd5] text-white text-sm font-bold disabled:opacity-60 transition-colors">
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ── Main Page ──────────────────────────────────────────────────────────── */
export default function DepartmentsPage() {
  const [activeTab, setActiveTab] = useState('health');
  const [motorSub, setMotorSub]   = useState('all');
  const [policies, setPolicies]   = useState([]);
  const [stats, setStats]         = useState({});
  const [loading, setLoading]     = useState(true);
  const [company, setCompany]     = useState('');
  const [status, setStatus]       = useState('');
  const [search, setSearch]       = useState('');
  const [page, setPage]           = useState(1);
  const [total, setTotal]         = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showAdd, setShowAdd]     = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [renewingId, setRenewingId] = useState(null);
  const searchTimeout             = useRef();
  const LIMIT = 30;

  const currentTab = DEPT_TABS.find(t => t.key === activeTab);
  const types = activeTab === 'motor'
    ? MOTOR_SUBTABS.find(s => s.key === motorSub)?.types || ['motor_2w','motor_4w','gcv']
    : currentTab?.types || [];

  const fetchStats = useCallback(() => {
    api.get('/groups/stats').then(r => {
      const map = {};
      (r.data.data?.deptStats || []).forEach(d => { map[d._id] = d; });
      setStats(map);
    }).catch(() => {});
  }, []);

  const fetchPolicies = useCallback(() => {
    if (!types.length) return;
    setLoading(true);
    const params = new URLSearchParams();
    types.forEach(t => params.append('type', t));
    if (company) params.append('company', company);
    if (status)  params.append('status', status);
    if (search)  params.append('search', search);
    params.append('page', page);
    params.append('limit', LIMIT);

    api.get(`/policies?${params.toString()}`)
      .then(r => {
        setPolicies(r.data.data || []);
        setTotal(r.data.total || 0);
        setTotalPages(r.data.pages || 1);
      })
      .catch(() => toast.error('Failed to load policies'))
      .finally(() => setLoading(false));
  }, [types.join(','), company, status, search, page]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(fetchPolicies, search ? 350 : 0);
    return () => clearTimeout(searchTimeout.current);
  }, [fetchPolicies, search]);

  const handleTabChange = t => { setActiveTab(t); setMotorSub('all'); setCompany(''); setStatus(''); setSearch(''); setPage(1); };

  const deptCount   = tab => DEPT_TABS.find(d => d.key === tab)?.types.reduce((s, k) => s + (stats[k]?.count || 0), 0) || 0;
  const deptPremium = tab => DEPT_TABS.find(d => d.key === tab)?.types.reduce((s, k) => s + (stats[k]?.premium || 0), 0) || 0;
  const totalPolicies = Object.values(stats).reduce((s, d) => s + (d?.count || 0), 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-[#1a2d70]">Departments</h1>
          <p className="text-gray-500 text-sm">Browse and manage policies by insurance category</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 text-sm bg-[#1a2d70] text-white px-4 py-2 rounded-lg hover:bg-[#3b9bd5] font-semibold transition-colors shadow-sm">
          ➕ New Policy
        </button>
      </div>

      {/* Dept Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {DEPT_TABS.map(tab => (
          <button key={tab.key} onClick={() => handleTabChange(tab.key)}
            className={`rounded-xl p-4 text-left transition-all border-2 ${activeTab === tab.key ? 'border-[#1a2d70] bg-[#1a2d70] text-white shadow-lg' : 'border-transparent bg-white hover:border-gray-200 shadow-sm'}`}>
            <div className="text-2xl mb-2">{tab.icon}</div>
            <div className={`font-bold text-sm ${activeTab === tab.key ? 'text-white' : 'text-[#1a2d70]'}`}>{tab.label}</div>
            <div className={`text-xl font-black mt-1 ${activeTab === tab.key ? 'text-white' : 'text-[#1a2d70]'}`}>{deptCount(tab.key).toLocaleString()}</div>
            <div className={`text-xs mt-0.5 ${activeTab === tab.key ? 'text-white/70' : 'text-gray-400'}`}>{formatCurrency(deptPremium(tab.key))}</div>
          </button>
        ))}
      </div>

      {/* Breakdown Bar */}
      {Object.keys(stats).length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Portfolio Breakdown</h3>
          <div className="space-y-3">
            {DEPT_TABS.map(tab => (
              <DeptStatBar key={tab.key} label={tab.label}
                count={deptCount(tab.key)} premium={deptPremium(tab.key)}
                total={totalPolicies} color={tab.color} />
            ))}
          </div>
        </div>
      )}

      {/* Motor Sub-tabs */}
      {activeTab === 'motor' && (
        <div className="flex gap-2 flex-wrap">
          {MOTOR_SUBTABS.map(s => (
            <button key={s.key} onClick={() => { setMotorSub(s.key); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${motorSub === s.key ? 'bg-[#1a2d70] text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:border-[#3b9bd5]'}`}>
              {s.label}
              <span className={`ml-1.5 text-xs ${motorSub === s.key ? 'text-white/70' : 'text-gray-400'}`}>
                {s.types.reduce((acc, k) => acc + (stats[k]?.count || 0), 0)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Search + Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-3">
        {/* Search row */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z"/>
            </svg>
            <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search customer, policy #, vehicle…"
              className="pl-9 pr-8 py-2 rounded-lg border border-gray-200 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]" />
            {search && (
              <button onClick={() => { setSearch(''); setPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-lg leading-none">×</button>
            )}
          </div>

          <select value={company} onChange={e => { setCompany(e.target.value); setPage(1); }}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]">
            <option value="">All Companies</option>
            {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="renewed">Renewed</option>
          </select>

          {(company || status || search) && (
            <button onClick={() => { setCompany(''); setStatus(''); setSearch(''); setPage(1); }}
              className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-2 rounded-lg hover:bg-red-50">
              Clear all
            </button>
          )}
          <div className="ml-auto text-sm text-gray-400">{total} policies</div>
        </div>
      </div>

      {/* Policy Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-[#1a2d70] flex items-center gap-2">
            <span className="text-xl">{currentTab?.icon}</span>
            {currentTab?.label} Policies
            {activeTab === 'motor' && motorSub !== 'all' && ` — ${MOTOR_SUBTABS.find(s => s.key === motorSub)?.label}`}
          </h2>
          <span className="text-xs text-gray-400 bg-gray-50 px-3 py-1 rounded-full">{total} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Customer</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Policy No.</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Company</th>
                {activeTab === 'motor' && <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Vehicle</th>}
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Type</th>
                <th className="text-right px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Premium</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Expires</th>
                <th className="text-center px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider">Status</th>
                <th className="text-center px-4 py-3 font-bold text-gray-500 text-xs uppercase tracking-wider min-w-[140px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: activeTab === 'motor' ? 9 : 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded"></div></td>
                    ))}
                  </tr>
                ))
              ) : policies.length === 0 ? (
                <tr>
                  <td colSpan={activeTab === 'motor' ? 9 : 8} className="text-center text-gray-400 py-12">
                    {search || company || status ? 'No policies match your search / filters' : 'No policies found'}
                  </td>
                </tr>
              ) : policies.map(p => {
                const daysLeft = Math.ceil((new Date(p.endDate) - new Date()) / 86400000);
                return (
                  <tr key={p._id} className="hover:bg-gray-50/60 transition-colors group">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-800">{p.customerId?.name || '—'}</div>
                      <div className="text-xs text-gray-400">{p.customerId?.phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-600 bg-gray-50 px-2 py-0.5 rounded">{p.policyNumber}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{p.company}</td>
                    {activeTab === 'motor' && (
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs">{p.vehicleNumber || '—'}</span>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <span className="text-xs bg-[#1a2d70]/10 text-[#1a2d70] px-2 py-0.5 rounded-full font-semibold capitalize">
                        {p.type?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#1a2d70]">{formatCurrency(p.premium)}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-700">{formatDate(p.endDate)}</div>
                      {p.status === 'active' && daysLeft > 0 && daysLeft <= 30 && (
                        <div className="text-xs text-orange-500 font-medium">{daysLeft}d left</div>
                      )}
                      {p.status === 'active' && daysLeft <= 0 && (
                        <div className="text-xs text-red-500 font-medium">Overdue</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATUS_COLORS[p.status] || STATUS_COLORS.expired}`}>
                        {p.status?.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setEditingId(p._id)}
                          className="text-xs text-[#1a2d70] border border-[#1a2d70]/20 px-2.5 py-1.5 rounded-lg hover:bg-[#1a2d70]/5 font-semibold">
                          Edit
                        </button>
                        {(p.status === 'active' || p.status === 'expired') && (
                          <button
                            onClick={() => setRenewingId(p._id)}
                            className="text-xs text-emerald-700 border border-emerald-200 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 font-semibold">
                            Renew
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination + company summary */}
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex flex-wrap items-center justify-between gap-3">
          {!loading && policies.length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs text-gray-500 items-center">
              <span className="font-semibold text-gray-700">By company:</span>
              {Object.entries(
                policies.reduce((acc, p) => { acc[p.company] = (acc[p.company] || 0) + 1; return acc; }, {})
              ).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, cnt]) => (
                <span key={name} className="bg-white border border-gray-200 px-2 py-0.5 rounded-full">
                  {name}: <strong>{cnt}</strong>
                </span>
              ))}
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex gap-2 ml-auto">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed">
                Prev
              </button>
              <span className="text-xs text-gray-500 self-center">Page {page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed">
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {showAdd && (
        <AddPolicyModal
          defaultType={activeTab !== 'motor' ? currentTab?.types[0] : ''}
          onClose={() => setShowAdd(false)}
          onSuccess={() => { fetchPolicies(); fetchStats(); }}
        />
      )}

      {editingId && (
        <EditPolicyModal
          policyId={editingId}
          onClose={() => setEditingId(null)}
          onSuccess={() => { setEditingId(null); fetchPolicies(); fetchStats(); }}
        />
      )}

      {renewingId && (
        <RenewPolicyModal
          policyId={renewingId}
          onClose={() => setRenewingId(null)}
          onSuccess={() => { setRenewingId(null); fetchPolicies(); fetchStats(); }}
        />
      )}
    </div>
  );
}
