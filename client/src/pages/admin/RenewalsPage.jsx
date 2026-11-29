import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { EscalationModal } from './RenewalDeskPage';
import QuotationPanel from './QuotationPanel';
import TimePickerAMPM from '../../components/admin/TimePickerAMPM';
import { formatDate, formatCurrency, getDaysLeft, POLICY_TYPE_LABELS, POLICY_TYPE_ICONS, generateWhatsAppMessage, COMPANIES, telLink } from '../../utils/helpers';

/* ── constants ─────────────────────────────────────────────────────────── */

const FOLLOW_UP = {
  pending:       { label: 'Pending',       color: 'bg-gray-100 text-gray-500',    dot: 'bg-gray-400' },
  called:        { label: 'Called',         color: 'bg-blue-100 text-blue-700',   dot: 'bg-blue-500' },
  quote_sent:    { label: 'Quote Sent',     color: 'bg-purple-100 text-purple-700', dot: 'bg-purple-500' },
  follow_up:     { label: 'Follow Up',      color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
  not_interested:{ label: 'Not Interested', color: 'bg-red-100 text-red-600',     dot: 'bg-red-500' },
};

const DEPT_FILTERS = [
  { key: '',         label: 'All Types' },
  { key: 'health',   label: '🏥 Health' },
  { key: 'motor_2w', label: '🏍️ Motorcycle' },
  { key: 'motor_4w', label: '🚗 Car' },
  { key: 'gcv',      label: '🚛 Truck' },
  { key: 'pa',       label: '🛡️ PA' },
  { key: 'life',     label: '💚 Life' },
  { key: 'term',     label: '📋 Income' },
  { key: 'other',    label: '🏢 Other' },
];

function fmtCur(n) {
  if (!n && n !== 0) return '—';
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000)   return `$${(n/1000).toFixed(1)}K`;
  return `$${n}`;
}

/* ── Stat Card ─────────────────────────────────────────────────────────── */
function StatCard({ label, value, color, sub }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className={`text-2xl font-black ${color}`}>{value}</div>
      <div className="text-xs text-gray-500 font-medium mt-0.5">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

/* ── Renew Policy Modal ─────────────────────────────────────────────────── */
function RenewModal({ policy, onClose, onSuccess, prefillQuote }) {
  const defaultStart = policy?.endDate ? policy.endDate.slice(0,10) : '';
  const defaultEnd   = policy?.endDate
    ? new Date(new Date(policy.endDate).setFullYear(new Date(policy.endDate).getFullYear()+1)).toISOString().slice(0,10)
    : '';

  const [form, setForm] = useState({
    policyNumber:   '',
    company:        prefillQuote?.company  || policy?.company || '',
    startDate:      defaultStart,
    endDate:        defaultEnd,
    premium:        prefillQuote?.premium  || policy?.premium || '',
    sumInsured:     prefillQuote?.sumInsured || policy?.sumInsured || '',
    agentName:      policy?.agentName || '',
    notes:          '',
    commissionRate: prefillQuote?.commissionRate || '',
  });
  const [saving, setSaving]         = useState(false);
  const fileRef                     = useRef();

  const commissionAmount = Math.round(
    (Number(form.premium) || 0) * (Number(form.commissionRate) || 0) / 100
  );

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!form.policyNumber.trim()) return toast.error('New policy number is required');
    setSaving(true);
    try {
      await api.post(`/policies/${policy._id}/renew-new`, {
        ...form,
        commissionRate:   Number(form.commissionRate) || undefined,
        commissionAmount: commissionAmount || undefined,
      });
      toast.success('Policy renewed! New policy created.');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Renewal failed');
    } finally { setSaving(false); }
  };

  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[92vh] flex flex-col">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-white font-black text-lg">Renew Policy</h2>
            <p className="text-white/60 text-xs mt-0.5">
              {POLICY_TYPE_ICONS[policy?.type]} {POLICY_TYPE_LABELS[policy?.type]} · {policy?.customerId?.name}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4 overflow-y-auto">
          {/* Old policy ref */}
          <div className="bg-gray-50 rounded-xl px-4 py-3 text-xs text-gray-500 flex flex-wrap gap-4">
            <span><span className="font-semibold text-gray-700">Old #: </span>{policy?.policyNumber}</span>
            <span><span className="font-semibold text-gray-700">Expired: </span>{formatDate(policy?.endDate)}</span>
            <span><span className="font-semibold text-gray-700">Old Premium: </span>{formatCurrency(policy?.premium)}</span>
          </div>


          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">New Policy Number *</label>
              <input name="policyNumber" value={form.policyNumber} onChange={handle} required placeholder="Enter new policy number" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Company</label>
              <select name="company" value={form.company} onChange={handle} className={inp}>
                {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Agent Name</label>
              <input name="agentName" value={form.agentName} onChange={handle} placeholder="Agent name" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date</label>
              <input type="date" name="startDate" value={form.startDate} onChange={handle} className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">End Date</label>
              <input type="date" name="endDate" value={form.endDate} onChange={handle} className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">New Premium ($)</label>
              <input type="number" name="premium" value={form.premium} onChange={handle} placeholder="Premium amount" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Sum Insured ($)</label>
              <input type="number" name="sumInsured" value={form.sumInsured} onChange={handle} placeholder="Sum insured" className={inp} />
            </div>

            {/* Commission section */}
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Commission % (optional)</label>
              <input type="number" step="0.1" name="commissionRate" value={form.commissionRate} onChange={handle} placeholder="e.g. 15" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Commission Amt (auto)</label>
              <div className={inp + ' bg-emerald-50 text-emerald-700 font-bold pointer-events-none'}>
                {commissionAmount > 0 ? `$${commissionAmount.toLocaleString('en-AU')}` : '—'}
              </div>
            </div>

            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
              <textarea name="notes" value={form.notes} onChange={handle} rows={2} placeholder="Any remarks..." className={inp + ' resize-none'} />
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] hover:bg-[#3b9bd5] text-white text-sm font-bold disabled:opacity-60 transition-colors">
              {saving ? 'Saving…' : '✓ Confirm Renewal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Import Excel Modal ─────────────────────────────────────────────────── */
function ImportExcelModal({ onClose, onSuccess }) {
  const [file, setFile]           = useState(null);
  const [dragOver, setDragOver]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState(null);
  const fileRef                   = useRef();

  const handleFile = f => {
    if (!f) return;
    if (!f.name.match(/\.xlsx$/i)) { toast.error('Only .xlsx files'); return; }
    setFile(f);
    setResult(null);
  };

  const submit = async () => {
    if (!file) return toast.error('Select a file first');
    setLoading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const r = await api.post('/policies/import-excel', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(r.data);
      if (r.data.created > 0) onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <h2 className="text-white font-black text-lg">Import from Excel</h2>
            <p className="text-white/70 text-xs mt-0.5">Upload renewal sheet — customers &amp; policies created automatically</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>

        <div className="p-6 space-y-4">
          {!result ? (
            <>
              {/* Drop zone */}
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragOver ? 'border-[#3b9bd5] bg-blue-50' : file ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 hover:border-[#3b9bd5] hover:bg-gray-50'
                }`}>
                <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={e => handleFile(e.target.files[0])} />
                {file ? (
                  <div>
                    <div className="text-3xl mb-1">📊</div>
                    <p className="font-bold text-emerald-700 text-sm">{file.name}</p>
                    <p className="text-xs text-emerald-600 mt-0.5">{(file.size / 1024).toFixed(0)} KB — ready to import</p>
                    <button onClick={e => { e.stopPropagation(); setFile(null); }}
                      className="mt-2 text-xs text-red-400 hover:text-red-600 font-semibold">Remove</button>
                  </div>
                ) : (
                  <div>
                    <div className="text-3xl mb-2">📂</div>
                    <p className="font-semibold text-gray-600 text-sm">Drop Excel file here or click to browse</p>
                    <p className="text-xs text-gray-400 mt-1">The renewal register (.xlsx): master sheet and department sheets</p>
                  </div>
                )}
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 text-xs text-amber-700">
                <strong>What happens:</strong> columns are found by their headings, insurer and product spellings are matched, phone numbers are checked, and rows repeated across sheets are merged. Re-importing the same file updates records instead of duplicating them. For a full preview and error report, use the Import page.
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
                <button onClick={submit} disabled={!file || loading}
                  className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] text-white text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block"></span> Importing…</> : '⬆ Import'}
                </button>
              </div>
            </>
          ) : (
            /* Result view */
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                  <div className="text-3xl font-black text-emerald-700">{result.created}</div>
                  <div className="text-xs text-emerald-600 font-semibold mt-0.5">Created</div>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                  <div className="text-3xl font-black text-gray-500">{result.skipped}</div>
                  <div className="text-xs text-gray-500 font-semibold mt-0.5">Skipped</div>
                </div>
                <div className={`border rounded-xl p-4 text-center ${result.errored > 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                  <div className={`text-3xl font-black ${result.errored > 0 ? 'text-red-600' : 'text-gray-400'}`}>{result.errored}</div>
                  <div className="text-xs text-gray-500 font-semibold mt-0.5">Errors</div>
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-800 font-semibold text-center">
                {result.message}
              </div>

              {result.errors?.length > 0 && (
                <div className="bg-red-50 border border-red-100 rounded-xl p-3 max-h-36 overflow-y-auto">
                  <p className="text-xs font-bold text-red-700 mb-1">Error details:</p>
                  {result.errors.map((e, i) => <p key={i} className="text-xs text-red-600">{e}</p>)}
                </div>
              )}

              <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-[#1a2d70] text-white text-sm font-bold">Done</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Edit Customer Modal ────────────────────────────────────────────────── */
function EditCustomerModal({ customerId, onClose, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const h = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  useEffect(() => {
    api.get(`/customers/${customerId}`)
      .then(r => {
        const c = r.data.data;
        setForm({
          name:      c.name || '',
          phone:     c.phone || '',
          email:     c.email || '',
          dob:       c.dob ? c.dob.slice(0, 10) : '',
          groupCode: c.groupCode || '',
          address:   c.address || '',
          notes:     c.notes || '',
        });
      })
      .catch(() => toast.error('Failed to load customer'));
  }, [customerId]);

  const submit = async e => {
    e.preventDefault();
    if (!form.name || !form.phone) return toast.error('Name and phone required');
    setSaving(true);
    try {
      const res = await api.put(`/customers/${customerId}`, form);
      toast.success('Customer updated!');
      onSaved(res.data.data);
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    finally { setSaving(false); }
  };

  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between">
          <h2 className="text-white font-black text-lg">Edit Customer</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        {!form ? (
          <div className="p-12 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-[#1a2d70] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Full Name *</label>
                <input name="name" value={form.name} onChange={h} required className={inp} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Phone *</label>
                <input name="phone" value={form.phone} onChange={h} required className={inp} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Email</label>
                <input type="email" name="email" value={form.email} onChange={h} className={inp} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Date of Birth</label>
                <input type="date" name="dob" value={form.dob} onChange={h} className={inp} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Group Code</label>
                <input name="groupCode" value={form.groupCode} onChange={e => setForm(f => ({ ...f, groupCode: e.target.value.toUpperCase() }))} className={inp + ' font-mono uppercase'} />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Address</label>
                <input name="address" value={form.address} onChange={h} className={inp} />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
                <textarea name="notes" value={form.notes} onChange={h} rows={2} className={inp + ' resize-none'} />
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

/* ── Quick Reminder Modal ───────────────────────────────────────────────── */
function localDateStr(d) {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function QuickReminderModal({ customerName, customerPhone, policyType, onClose }) {
  const now        = new Date();
  const todayStr   = localDateStr(now);
  const twoDaysOut = localDateStr(new Date(now.getTime() + 2 * 86400000));

  const [form, setForm]   = useState({
    title:         `Follow-up: ${customerName}`,
    customerName,
    customerPhone,
    dueDate:       twoDaysOut,
    dueTime:       '10:00',
    note:          policyType ? `Regarding ${policyType} renewal` : '',
    priority:      'medium',
  });
  const [saving, setSaving] = useState(false);
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const isPast = () => {
    if (!form.dueDate) return false;
    const n = new Date();
    const today = localDateStr(n);
    if (form.dueDate > today) return false;
    if (form.dueDate < today) return true;
    if (!form.dueTime) return false;
    const nowTime = `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;
    return form.dueTime < nowTime;
  };

  const submit = async e => {
    e.preventDefault();
    if (isPast()) return toast.error('Cannot set a reminder in the past');
    setSaving(true);
    try {
      await api.post('/reminders', form);
      toast.success('Reminder set!');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save reminder');
    }
    finally { setSaving(false); }
  };

  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400';

  const QUICK_DAYS = [1, 2, 3, 7];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-white font-black text-base">Set Reminder</h2>
            <p className="text-white/70 text-xs mt-0.5">{customerName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3">
          {/* Quick day buttons */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1.5">Call back in:</p>
            <div className="flex gap-2">
              {QUICK_DAYS.map(d => {
                const date = localDateStr(new Date(now.getTime() + d * 86400000));
                return (
                  <button key={d} type="button"
                    onClick={() => setForm(f => ({ ...f, dueDate: date }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-colors ${form.dueDate === date ? 'bg-amber-500 text-white border-amber-500' : 'border-gray-200 text-gray-600 hover:border-amber-300'}`}>
                    {d === 1 ? 'Tomorrow' : `${d}d`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Date</label>
              <input type="date" name="dueDate" value={form.dueDate} onChange={handle} min={todayStr} className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Time</label>
              <TimePickerAMPM name="dueTime" value={form.dueTime} onChange={handle} />
              {isPast() && (
                <p className="text-xs text-red-500 mt-1">⚠️ This time has already passed</p>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Note</label>
            <input name="note" value={form.note} onChange={handle} placeholder="What to discuss…" className={inp} />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Priority</label>
            <div className="flex gap-2">
              {['low','medium','high'].map(p => (
                <button key={p} type="button"
                  onClick={() => setForm(f => ({ ...f, priority: p }))}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold border capitalize transition-colors ${form.priority === p
                    ? p === 'high' ? 'bg-red-500 text-white border-red-500'
                      : p === 'medium' ? 'bg-orange-400 text-white border-orange-400'
                      : 'bg-gray-400 text-white border-gray-400'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold disabled:opacity-60 transition-colors">
              {saving ? 'Saving…' : '⏰ Set Reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Renewal Card ───────────────────────────────────────────────────────── */
function RenewalCard({ policy, onStatusChange, onRenew, isExpired }) {
  const [showNote, setShowNote]         = useState(false);
  const [note, setNote]                 = useState(policy.renewalNote || '');
  const [savingNote, setSavingNote]     = useState(false);
  const [editingCust, setEditingCust]   = useState(false);
  const [custOverride, setCustOverride] = useState(null);
  const [showReassign, setShowReassign]   = useState(false);
  const [showEscalate, setShowEscalate]   = useState(false);
  const [showQuotes, setShowQuotes]       = useState(false);
  const [renewPrefill, setRenewPrefill]   = useState(null);
  const [showReminder, setShowReminder]   = useState(false);
  const noteRef = useRef();

  // Calls go through the staff member's own phone (tel: link); the call is logged on their desk
  const logCall = () => {
    api.post('/daily-logs/activity', { action: 'Renewal call', note: `${customer?.name || ''} · ${policy.policyNumber}` }).catch(() => {});
  };

  const emailReminder = async () => {
    try {
      await api.post(`/policies/${policy._id}/remind`);
      const subject = `Your ${POLICY_TYPE_LABELS[policy.type]} policy ${policy.policyNumber} is due for renewal`;
      const body = `Hello ${customer.name},\n\nYour ${POLICY_TYPE_LABELS[policy.type]} policy (No. ${policy.policyNumber}) with ${policy.company} ends on ${formatDate(policy.endDate)}.\n\nPlease reply to this email or call us to renew and stay covered.\n\nKind regards,\nPolicyNest`;
      window.location.href = `mailto:${customer.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      toast.success('Reminder recorded. Your email app is opening.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'No email on file');
    }
  };

  const days     = getDaysLeft(policy.endDate);
  const customer = custOverride || policy.customerId;
  const fu       = FOLLOW_UP[policy.renewalStatus || 'pending'] || FOLLOW_UP.pending;

  const urgencyBorder = isExpired          ? 'border-l-gray-400'
    : days <= 2  ? 'border-l-red-600'
    : days <= 7  ? 'border-l-red-400'
    : days <= 15 ? 'border-l-orange-400'
    : 'border-l-emerald-400';

  const urgencyBg = isExpired      ? ''
    : days <= 2  ? 'bg-red-50'
    : days <= 7  ? 'bg-red-50/40'
    : days <= 15 ? 'bg-orange-50/40'
    : '';

  const handleStatusChange = async (val) => {
    onStatusChange(policy._id, { renewalStatus: val });
  };

  const saveNote = async () => {
    setSavingNote(true);
    try {
      await api.patch(`/policies/${policy._id}/renewal-status`, { renewalNote: note });
      onStatusChange(policy._id, { renewalNote: note }, true);
      setShowNote(false);
      toast.success('Note saved');
    } catch { toast.error('Failed to save note'); }
    finally { setSavingNote(false); }
  };

  return (
    <div className={`bg-white rounded-xl border border-gray-100 border-l-4 ${urgencyBorder} ${urgencyBg} shadow-sm p-4`}>
      {/* Row 1: type + days badge + follow-up status */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-lg">{POLICY_TYPE_ICONS[policy.type] || '📄'}</span>
          <span className="font-bold text-[#1a2d70] text-sm">{POLICY_TYPE_LABELS[policy.type]}</span>
          {isExpired ? (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
              EXPIRED {Math.abs(days)}d ago
            </span>
          ) : days <= 2 ? (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-600 text-white animate-pulse">
              ⚠️ {days}d LEFT
            </span>
          ) : (
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${days<=7?'bg-red-100 text-red-700':days<=15?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}`}>
              {days}d left
            </span>
          )}
        </div>

        {/* Follow-up status selector */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${fu.dot}`}></span>
          <select
            value={policy.renewalStatus || 'pending'}
            onChange={e => handleStatusChange(e.target.value)}
            className={`text-xs font-semibold px-2 py-1 rounded-lg border-0 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b9bd5] ${fu.color}`}
          >
            {Object.entries(FOLLOW_UP).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: customer info */}
      <div className="mt-2 flex items-center gap-2 flex-wrap">
        <div className="w-7 h-7 bg-[#1a2d70]/10 rounded-full flex items-center justify-center text-[#1a2d70] text-xs font-black flex-shrink-0">
          {customer?.name?.[0] || '?'}
        </div>
        <Link to={`/admin/customers/${customer?._id}`}
          className="font-bold text-[#1a2d70] hover:text-[#3b9bd5] text-sm transition-colors">
          {customer?.name || '—'}
        </Link>
        {customer?.phone && <span className="text-xs text-gray-400">· {customer.phone}</span>}
        {customer?.groupCode && (
          <span className="text-xs font-mono bg-[#1a2d70]/8 text-[#1a2d70] px-1.5 py-0.5 rounded font-semibold">
            {customer.groupCode}
          </span>
        )}
        {customer?._id && (
          <button onClick={() => setEditingCust(true)} title="Edit customer"
            className="ml-auto text-gray-300 hover:text-[#1a2d70] transition-colors flex-shrink-0 p-0.5 rounded hover:bg-gray-100">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
        )}
      </div>

      {/* Row 3: policy details grid */}
      <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-xs">
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-14 flex-shrink-0">Company</span>
          <span className="font-semibold text-gray-700 truncate">{policy.company}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-14 flex-shrink-0">Policy #</span>
          <span className="font-mono font-semibold text-gray-700 truncate">{policy.policyNumber}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-14 flex-shrink-0">Premium</span>
          <span className="font-black text-[#1a2d70]">{formatCurrency(policy.premium)}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-14 flex-shrink-0">Expires</span>
          <span className={`font-semibold ${isExpired?'text-gray-500':days<=7?'text-red-600':days<=15?'text-orange-500':'text-gray-700'}`}>
            {formatDate(policy.endDate)}
          </span>
        </div>
        {policy.sumInsured > 0 && (
          <div className="flex gap-1.5">
            <span className="text-gray-400 w-14 flex-shrink-0">SI</span>
            <span className="font-semibold text-gray-700">{fmtCur(policy.sumInsured)}</span>
          </div>
        )}
        {policy.agentName && (
          <div className="flex gap-1.5">
            <span className="text-gray-400 w-14 flex-shrink-0">Agent</span>
            <span className="text-gray-600 truncate">{policy.agentName}</span>
          </div>
        )}
        {policy.vehicleNumber && (
          <div className="flex gap-1.5">
            <span className="text-gray-400 w-14 flex-shrink-0">Vehicle</span>
            <span className="font-mono font-semibold text-gray-700">{policy.vehicleNumber}</span>
          </div>
        )}
        {(policy.code || policy.agency) && (
          <div className="flex gap-1.5">
            <span className="text-gray-400 w-14 flex-shrink-0">Code</span>
            <span className="text-gray-600 truncate">{[policy.code, policy.agency].filter(Boolean).join(' · ')}</span>
          </div>
        )}
        {policy.extraBusiness && (
          <div className="flex gap-1.5">
            <span className="text-gray-400 w-14 flex-shrink-0">Biz</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">{policy.extraBusiness}</span>
          </div>
        )}
      </div>

      {/* Note */}
      {policy.renewalNote && !showNote && (
        <div className="mt-2 flex items-start gap-1.5 bg-yellow-50 border border-yellow-200 rounded-lg px-2.5 py-1.5">
          <span className="text-yellow-500 text-xs mt-0.5">📝</span>
          <p className="text-xs text-yellow-800 flex-1">{policy.renewalNote}</p>
          <button onClick={() => { setShowNote(true); setTimeout(() => noteRef.current?.focus(), 50); }}
            className="text-yellow-600 hover:text-yellow-800 text-xs underline flex-shrink-0">edit</button>
        </div>
      )}
      {showNote && (
        <div className="mt-2 space-y-1.5">
          <textarea ref={noteRef} rows={2} value={note} onChange={e => setNote(e.target.value)}
            placeholder="Add follow-up note…"
            className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5] resize-none" />
          <div className="flex gap-2">
            <button onClick={saveNote} disabled={savingNote}
              className="text-xs bg-[#1a2d70] text-white px-3 py-1.5 rounded-lg hover:bg-[#3b9bd5] disabled:opacity-50 font-semibold">
              {savingNote ? 'Saving…' : 'Save Note'}
            </button>
            <button onClick={() => { setShowNote(false); setNote(policy.renewalNote||''); }}
              className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1.5">Cancel</button>
          </div>
        </div>
      )}

      {/* Actions row */}
      <div className="mt-3 flex items-center gap-2 flex-wrap">
        <a href={generateWhatsAppMessage(customer, policy)} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs bg-[#25d366] text-white px-3 py-1.5 rounded-lg hover:bg-[#20b858] font-semibold transition-colors">
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          WhatsApp
        </a>
        {!showNote && (
          <button onClick={() => { setShowNote(true); setTimeout(() => noteRef.current?.focus(), 50); }}
            className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 px-3 py-1.5 rounded-lg hover:border-gray-300 transition-colors">
            📝 {policy.renewalNote ? 'Edit Note' : 'Add Note'}
          </button>
        )}
        {customer?.phone && (
          <a href={telLink(customer.phone)} onClick={logCall}
            className="flex items-center gap-1 text-xs text-green-700 border border-green-200 px-3 py-1.5 rounded-lg hover:bg-green-50 transition-colors font-semibold">
            📞 Call
          </a>
        )}
        <button onClick={emailReminder}
          className="text-xs text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors">
          📧 Email
        </button>
        <button onClick={() => setShowReassign(true)}
          className="text-xs text-violet-600 border border-violet-200 px-3 py-1.5 rounded-lg hover:bg-violet-50 transition-colors font-semibold">
          👥 Group
        </button>
        <button onClick={() => setShowReminder(true)}
          className="text-xs text-amber-600 border border-amber-200 px-3 py-1.5 rounded-lg hover:bg-amber-50 transition-colors font-semibold">
          ⏰ Remind
        </button>
        <button onClick={() => setShowEscalate(true)}
          className="text-xs text-red-600 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors font-semibold">
          📋 Escalate
        </button>
        <button onClick={() => setShowQuotes(true)}
          className="text-xs text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors font-semibold">
          📊 Quotes
        </button>
        {!isExpired && (
          <button onClick={() => onRenew(policy, renewPrefill)}
            className="ml-auto text-xs bg-[#1a2d70] text-white px-4 py-1.5 rounded-lg hover:bg-[#3b9bd5] font-bold transition-colors">
            ✓ Renew
          </button>
        )}
      </div>

      {editingCust && customer?._id && (
        <EditCustomerModal
          customerId={customer._id}
          onClose={() => setEditingCust(false)}
          onSaved={c => { setCustOverride(c); setEditingCust(false); }}
        />
      )}
      {showReassign && customer?._id && (
        <ReassignGroupModal
          customer={customer}
          onClose={() => setShowReassign(false)}
          onSaved={newCode => {
            setCustOverride({ ...customer, groupCode: newCode });
            setShowReassign(false);
          }}
        />
      )}
      {showEscalate && (
        <EscalationModal
          onClose={() => setShowEscalate(false)}
          onSaved={() => { setShowEscalate(false); toast.success('Task forwarded to manager/owner'); }}
          prefill={{
            customerName:  customer?.name  || '',
            customerPhone: customer?.phone || '',
            policyType:    POLICY_TYPE_LABELS[policy.type] || policy.type || '',
            type: policy.renewalStatus === 'not_interested' ? 'not_convinced' : 'follow_up',
          }}
        />
      )}
      {showQuotes && (
        <QuotationPanel
          policy={policy}
          onClose={() => setShowQuotes(false)}
          onUseQuote={q => {
            setRenewPrefill(q);
            setShowQuotes(false);
            onRenew(policy, q);
          }}
        />
      )}
      {showReminder && (
        <QuickReminderModal
          customerName={customer?.name || ''}
          customerPhone={customer?.phone || ''}
          policyType={POLICY_TYPE_LABELS[policy.type] || policy.type || ''}
          onClose={() => setShowReminder(false)}
        />
      )}
    </div>
  );
}

/* ── Reassign Group Modal ───────────────────────────────────────────────── */
function ReassignGroupModal({ customer, onClose, onSaved }) {
  const [newCode, setNewCode] = useState(customer?.groupCode || '');
  const [saving, setSaving]   = useState(false);
  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5] font-mono uppercase';

  const submit = async e => {
    e.preventDefault();
    const code = newCode.trim().toUpperCase();
    setSaving(true);
    try {
      const oldCode = customer?.groupCode || 'xxx';
      await api.patch(`/groups/${oldCode}/reassign`, { customerId: customer._id, newCode: code });
      toast.success(`${customer.name} moved to group ${code || '(none)'}`);
      onSaved(code);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="bg-gradient-to-r from-violet-600 to-purple-600 px-5 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <h2 className="text-white font-black text-base">Re-assign Group</h2>
            <p className="text-white/70 text-xs mt-0.5">{customer?.name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Current Group</label>
            <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-500">
              {customer?.groupCode || <span className="italic text-gray-400">none / xxx</span>}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">New Group Code</label>
            <input value={newCode} onChange={e => setNewCode(e.target.value.toUpperCase())}
              autoFocus className={inp} placeholder="e.g. BKP2 or leave blank to remove" />
            <p className="text-xs text-gray-400 mt-1">Enter a group code to assign, or clear to remove from group.</p>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-bold disabled:opacity-60">
              {saving ? 'Saving…' : 'Re-assign'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Add Customer Modal ─────────────────────────────────────────────────── */
const CUST_INIT = { name:'', phone:'', email:'', dob:'', groupCode:'', address:'', notes:'' };
function AddCustomerModal({ onClose, onSuccess }) {
  const [form, setForm]   = useState(CUST_INIT);
  const [saving, setSaving] = useState(false);
  const h = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!form.name || !form.phone) return toast.error('Name and phone are required');
    setSaving(true);
    try {
      const res = await api.post('/customers', form);
      toast.success(`Customer "${form.name}" added!`);
      onSuccess(res.data.data);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add customer'); }
    finally { setSaving(false); }
  };
  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between">
          <h2 className="text-white font-black text-lg">New Customer</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Full Name *</label>
              <input name="name" value={form.name} onChange={h} required placeholder="Customer full name" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Phone *</label>
              <input name="phone" value={form.phone} onChange={h} required placeholder="Mobile number" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Email</label>
              <input type="email" name="email" value={form.email} onChange={h} placeholder="Email address" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Date of Birth</label>
              <input type="date" name="dob" value={form.dob} onChange={h} className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Group Code</label>
              <input name="groupCode" value={form.groupCode} onChange={e => setForm(f=>({...f,groupCode:e.target.value.toUpperCase()}))} placeholder="e.g. GRP001" className={inp + ' font-mono uppercase'} />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Address</label>
              <input name="address" value={form.address} onChange={h} placeholder="Full address" className={inp} />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
              <textarea name="notes" value={form.notes} onChange={h} rows={2} placeholder="Any notes…" className={inp + ' resize-none'} />
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] hover:bg-[#3b9bd5] text-white text-sm font-bold disabled:opacity-60 transition-colors">
              {saving ? 'Adding…' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Add Policy Modal ───────────────────────────────────────────────────── */
const POLICY_TYPES = ['health','motor_2w','motor_4w','gcv','pa','life','term','other'];
const POLICY_INIT  = { type:'', company:'', policyNumber:'', premium:'', startDate:'', endDate:'', sumInsured:'', vehicleNumber:'', agentName:'', notes:'' };

function AddPolicyModal({ onClose, onSuccess }) {
  const [custSearch, setCustSearch]   = useState('');
  const [custResults, setCustResults] = useState([]);
  const [selectedCust, setSelectedCust] = useState(null);
  const [form, setForm]     = useState(POLICY_INIT);
  const [saving, setSaving] = useState(false);
  const searchRef           = useRef();

  // Debounced customer search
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

  const selectCust = (c) => {
    setSelectedCust(c);
    setCustSearch('');
    setCustResults([]);
  };

  const submit = async e => {
    e.preventDefault();
    if (!selectedCust) return toast.error('Select a customer first');
    if (!form.type || !form.company || !form.policyNumber) return toast.error('Type, company and policy number are required');
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries({ ...form, customerId: selectedCust._id }).forEach(([k,v]) => {
        if (v !== '' && v != null) fd.append(k, v);
      });
      await api.post('/policies', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Policy added successfully!');
      onSuccess();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add policy'); }
    finally { setSaving(false); }
  };

  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between sticky top-0">
          <h2 className="text-white font-black text-lg">New Policy</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          {/* Customer selector */}
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer *</label>
            {selectedCust ? (
              <div className="flex items-center justify-between bg-[#1a2d70]/8 rounded-lg px-3 py-2.5">
                <div>
                  <p className="font-bold text-[#1a2d70] text-sm">{selectedCust.name}</p>
                  <p className="text-xs text-gray-500">{selectedCust.phone}{selectedCust.groupCode ? ` · ${selectedCust.groupCode}` : ''}</p>
                </div>
                <button type="button" onClick={() => setSelectedCust(null)}
                  className="text-xs text-gray-400 hover:text-red-500 ml-2">Change</button>
              </div>
            ) : (
              <div className="relative">
                <input ref={searchRef} value={custSearch} onChange={e => setCustSearch(e.target.value)}
                  placeholder="Type customer name or phone to search…" className={inp} autoFocus />
                {custResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-gray-200 z-10 overflow-hidden">
                    {custResults.map(c => (
                      <button key={c._id} type="button" onClick={() => selectCust(c)}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#1a2d70]/5 transition-colors border-b border-gray-50 last:border-0">
                        <p className="font-semibold text-sm text-[#1a2d70]">{c.name}</p>
                        <p className="text-xs text-gray-500">{c.phone}{c.groupCode ? ` · Group: ${c.groupCode}` : ''}</p>
                      </button>
                    ))}
                  </div>
                )}
                {custSearch.length > 1 && custResults.length === 0 && (
                  <p className="text-xs text-gray-400 mt-1">No customers found — <button type="button" className="text-[#3b9bd5] underline" onClick={onClose}>add them first</button></p>
                )}
              </div>
            )}
          </div>

          {/* Policy fields */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Type *</label>
              <select value={form.type} onChange={e => setForm(f=>({...f,type:e.target.value}))} required className={inp}>
                <option value="">Select…</option>
                {POLICY_TYPES.map(t => <option key={t} value={t}>{POLICY_TYPE_LABELS[t] || t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Company *</label>
              <select value={form.company} onChange={e => setForm(f=>({...f,company:e.target.value}))} required className={inp}>
                <option value="">Select…</option>
                {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Number *</label>
              <input value={form.policyNumber} onChange={e => setForm(f=>({...f,policyNumber:e.target.value}))} required placeholder="e.g. MPL-HLTH-12345" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Premium ($) *</label>
              <input type="number" value={form.premium} onChange={e => setForm(f=>({...f,premium:e.target.value}))} required placeholder="Annual premium" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Sum Insured ($)</label>
              <input type="number" value={form.sumInsured} onChange={e => setForm(f=>({...f,sumInsured:e.target.value}))} placeholder="Coverage amount" className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date *</label>
              <input type="date" value={form.startDate} onChange={e => setForm(f=>({...f,startDate:e.target.value}))} required className={inp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">End Date *</label>
              <input type="date" value={form.endDate} onChange={e => setForm(f=>({...f,endDate:e.target.value}))} required className={inp} />
            </div>
            {['motor_2w','motor_4w','gcv'].includes(form.type) && (
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Vehicle Number</label>
                <input value={form.vehicleNumber} onChange={e => setForm(f=>({...f,vehicleNumber:e.target.value.toUpperCase()}))} placeholder="e.g. MH12AB1234" className={inp + ' font-mono uppercase'} />
              </div>
            )}
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Agent Name</label>
              <input value={form.agentName} onChange={e => setForm(f=>({...f,agentName:e.target.value}))} placeholder="Agent or broker name" className={inp} />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Notes</label>
              <textarea rows={2} value={form.notes} onChange={e => setForm(f=>({...f,notes:e.target.value}))} placeholder="Any remarks…" className={inp + ' resize-none'} />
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

/* ── Main Page ──────────────────────────────────────────────────────────── */
export default function RenewalsPage() {
  const [stats, setStats]           = useState(null);
  const [policies, setPolicies]     = useState([]);
  const [twoday, setTwoday]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeTab, setActiveTab]   = useState('later');
  const [search, setSearch]         = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [renewModal, setRenewModal] = useState(null);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showAddPolicy, setShowAddPolicy]     = useState(false);
  const [showImport, setShowImport]           = useState(false);
  const searchTimeout               = useRef();

  const fetchStats = useCallback(async () => {
    try {
      const r = await api.get('/policies/renewal-stats');
      setStats(r.data.data);
    } catch {}
  }, []);

  const fetchPolicies = useCallback(async (tab, dept, q) => {
    setLoading(true);
    try {
      const params = { tab };
      if (dept) params.dept   = dept;
      if (q)    params.search = q;
      const r = await api.get('/policies/renewals', { params });
      setPolicies(r.data.data || []);
    } catch { toast.error('Failed to load renewals'); }
    finally { setLoading(false); }
  }, []);

  const fetchTwoday = useCallback(async () => {
    try {
      const r = await api.get('/policies/renewals', { params: { tab: 'twoday' } });
      setTwoday(r.data.data || []);
    } catch {}
  }, []);

  // Initial load — default to 'later' since July 2026 data is 30-90 days out
  useEffect(() => {
    fetchStats();
    fetchTwoday();
    fetchPolicies('later', '', '');
  }, [fetchStats, fetchTwoday, fetchPolicies]);

  // Tab / filter changes
  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      fetchPolicies(activeTab, deptFilter, search);
    }, search ? 350 : 0);
    return () => clearTimeout(searchTimeout.current);
  }, [activeTab, deptFilter, search, fetchPolicies]);

  const handleStatusChange = async (policyId, update, silent = false) => {
    // Optimistic update
    setPolicies(prev => prev.map(p => p._id === policyId ? { ...p, ...update } : p));
    try {
      await api.patch(`/policies/${policyId}/renewal-status`, update);
      if (!silent) toast.success('Status updated');
    } catch {
      toast.error('Update failed');
      fetchPolicies(activeTab, deptFilter, search);
    }
  };

  const handleRenewSuccess = () => {
    fetchStats();
    fetchPolicies(activeTab, deptFilter, search);
  };

  const TABS = [
    { key: 'urgent',   label: '🔴 Urgent',    count: stats?.urgentCount   ?? '…', sub: '<7 days' },
    { key: 'soon',     label: '🟡 Soon',       count: stats?.soonCount     ?? '…', sub: '7–15 days' },
    { key: 'upcoming', label: '🟢 Upcoming',   count: stats?.upcomingCount ?? '…', sub: '15–30 days' },
    { key: 'later',    label: '📅 Later',      count: stats?.laterCount    ?? '…', sub: '30–90 days' },
    { key: 'expired',  label: '⚫ Expired',    count: stats?.expiredCount  ?? '…', sub: 'last 90 days' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-[#1a2d70]">Renewals</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track, follow up, and renew expiring policies</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setShowAddCustomer(true)}
            className="flex items-center gap-1.5 text-sm bg-white border border-gray-200 text-[#1a2d70] px-4 py-2 rounded-lg hover:border-[#3b9bd5] hover:bg-[#3b9bd5]/5 font-semibold transition-colors shadow-sm">
            <span>👤</span> New Customer
          </button>
          <button onClick={() => setShowImport(true)}
            className="flex items-center gap-1.5 text-sm bg-white border border-gray-200 text-emerald-700 px-4 py-2 rounded-lg hover:border-emerald-400 hover:bg-emerald-50 font-semibold transition-colors shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"/>
            </svg>
            Import Excel
          </button>
          <button onClick={() => setShowAddPolicy(true)}
            className="flex items-center gap-1.5 text-sm bg-[#1a2d70] text-white px-4 py-2 rounded-lg hover:bg-[#3b9bd5] font-semibold transition-colors shadow-sm">
            <span>➕</span> New Policy
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Premium at Risk" value={stats ? fmtCur(stats.premiumAtRisk) : '…'} color="text-[#1a2d70]" sub="next 90 days" />
        <StatCard label="Urgent <7d"      value={stats?.urgentCount   ?? '…'} color="text-red-600" />
        <StatCard label="Soon 7–15d"      value={stats?.soonCount     ?? '…'} color="text-orange-500" />
        <StatCard label="Upcoming 15–30d" value={stats?.upcomingCount ?? '…'} color="text-emerald-600" />
        <StatCard label="Later 30–90d"    value={stats?.laterCount    ?? '…'} color="text-blue-600" />
        <StatCard label="Expired (90d)"   value={stats?.expiredCount  ?? '…'} color="text-gray-500" />
      </div>

      {/* 2-Day Alert Banner */}
      {twoday.length > 0 && (
        <div className="bg-red-600 rounded-xl p-4 text-white">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl animate-pulse">⚠️</span>
            <div>
              <p className="font-black text-base">2-Day Alert — {twoday.length} polic{twoday.length===1?'y expires':'ies expire'} in 2 days!</p>
              <p className="text-red-200 text-xs">Email alerts sent automatically to customers &amp; renewal staff. Send WhatsApp now:</p>
            </div>
          </div>
          <div className="space-y-2">
            {twoday.map(p => (
              <div key={p._id} className="bg-white/15 rounded-xl px-3 py-2 flex items-center justify-between gap-3 flex-wrap">
                <div className="text-sm">
                  <span className="font-bold">{p.customerId?.name}</span>
                  <span className="text-red-200 text-xs ml-2">{POLICY_TYPE_LABELS[p.type]} · {p.policyNumber} · {p.company}</span>
                </div>
                <a href={generateWhatsAppMessage(p.customerId, p)} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 bg-[#25d366] text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-[#20b858] flex-shrink-0">
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  Send WhatsApp
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search + Dept Filter */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z"/>
            </svg>
            <input type="text" placeholder="Search by name, policy #, group code…" value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-8 py-2 rounded-lg border border-gray-200 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-lg">×</button>
            )}
          </div>
          <div className="text-sm text-gray-400">{policies.length} shown</div>
        </div>
        <div className="flex flex-wrap gap-2">
          {DEPT_FILTERS.map(f => (
            <button key={f.key} onClick={() => setDeptFilter(f.key)}
              className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-all ${deptFilter===f.key ? 'bg-[#1a2d70] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-xl border border-gray-100 shadow-sm p-1.5">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab===t.key ? 'bg-[#1a2d70] text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}>
            <div>{t.label}</div>
            <div className={`text-sm font-black mt-0.5 ${activeTab===t.key ? 'text-white' : ''}`}>{t.count}</div>
            <div className={`text-[10px] font-normal ${activeTab===t.key ? 'text-white/60' : 'text-gray-400'}`}>{t.sub}</div>
          </button>
        ))}
      </div>

      {/* Policy list */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-10 h-10 border-4 border-[#1a2d70] border-t-transparent rounded-full animate-spin"/>
        </div>
      ) : policies.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm text-center py-16">
          <div className="text-5xl mb-3">{activeTab==='expired' ? '📂' : '🎉'}</div>
          <p className="font-bold text-gray-600">
            {activeTab==='expired' ? 'No unrenewed expired policies' : 'No policies in this category'}
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {activeTab==='expired' ? 'Great — all recent policies are accounted for' : 'Great job keeping renewals up to date!'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {policies.map(policy => (
            <RenewalCard
              key={policy._id}
              policy={policy}
              isExpired={activeTab === 'expired'}
              onStatusChange={handleStatusChange}
              onRenew={(p, q) => setRenewModal({ policy: p, prefill: q || null })}
            />
          ))}
        </div>
      )}

      {/* Renew Modal */}
      {renewModal && (
        <RenewModal
          policy={renewModal.policy}
          prefillQuote={renewModal.prefill}
          onClose={() => setRenewModal(null)}
          onSuccess={handleRenewSuccess}
        />
      )}

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <AddCustomerModal
          onClose={() => setShowAddCustomer(false)}
          onSuccess={() => { setShowAddCustomer(false); fetchStats(); }}
        />
      )}

      {/* Add Policy Modal */}
      {showAddPolicy && (
        <AddPolicyModal
          onClose={() => setShowAddPolicy(false)}
          onSuccess={() => { setShowAddPolicy(false); fetchStats(); fetchPolicies(activeTab, deptFilter, search); }}
        />
      )}

      {/* Import Excel Modal */}
      {showImport && (
        <ImportExcelModal
          onClose={() => setShowImport(false)}
          onSuccess={() => { fetchStats(); fetchPolicies(activeTab, deptFilter, search); }}
        />
      )}
    </div>
  );
}
