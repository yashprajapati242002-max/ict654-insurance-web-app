import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import TimePickerAMPM from '../../components/admin/TimePickerAMPM';

const INP = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]';

const ESC_TYPE_LABELS = {
  not_convinced: 'Client Not Convinced',
  follow_up:     'Follow-Up Needed',
  renewal_done:  'Renewal Completed',
  callback:      'Callback Request',
  other:         'Other',
};
const ESC_TYPE_COLORS = {
  not_convinced: 'bg-red-100 text-red-700',
  follow_up:     'bg-orange-100 text-orange-700',
  renewal_done:  'bg-emerald-100 text-emerald-700',
  callback:      'bg-blue-100 text-blue-700',
  other:         'bg-gray-100 text-gray-600',
};
const PRIORITY_COLORS = {
  high:   'text-red-600 bg-red-50 border-red-200',
  medium: 'text-amber-600 bg-amber-50 border-amber-200',
  low:    'text-emerald-600 bg-emerald-50 border-emerald-200',
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function fmtDate(d) {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${day} ${months[parseInt(m)-1]}`;
}
function isOverdue(dueDate) {
  return dueDate && dueDate < todayStr();
}
function isToday(dueDate) {
  return dueDate === todayStr();
}
function fmt12(t) {
  if (!t) return '';
  const [hStr, m] = t.split(':');
  const h = parseInt(hStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12  = h % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

/* ── Escalation Create Modal ──────────────────────────────────────────── */
export function EscalationModal({ onClose, onSaved, prefill = {} }) {
  const [form, setForm] = useState({
    customerName:  prefill.customerName  || '',
    customerPhone: prefill.customerPhone || '',
    policyType:    prefill.policyType    || '',
    type:          prefill.type          || 'follow_up',
    toRole:        'all',
    note:          '',
  });
  const [saving, setSaving] = useState(false);
  const h = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!form.customerName.trim()) return toast.error('Customer name required');
    setSaving(true);
    try {
      await api.post('/escalations', form);
      toast.success('Forwarded to manager/owner!');
      onSaved();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-white font-black text-base">Forward to Manager / Owner</h2>
            <p className="text-white/60 text-xs mt-0.5">Escalate a client or task for action</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer Name *</label>
              <input name="customerName" value={form.customerName} onChange={h} required autoFocus className={INP} placeholder="Full name" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Phone</label>
              <input name="customerPhone" value={form.customerPhone} onChange={h} className={INP} placeholder="Mobile" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Policy Type</label>
              <select name="policyType" value={form.policyType} onChange={h} className={INP}>
                <option value="">Select…</option>
                {['Health','Motorcycle','Car','Truck','PA','Life','Income','Other'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Reason</label>
              <select name="type" value={form.type} onChange={h} className={INP}>
                {Object.entries(ESC_TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Send To</label>
              <select name="toRole" value={form.toRole} onChange={h} className={INP}>
                <option value="all">Manager &amp; Owner</option>
                <option value="manager">Manager Only</option>
                <option value="owner">Owner Only</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Note / Details</label>
              <textarea name="note" value={form.note} onChange={h} rows={3}
                placeholder="What happened? What action is needed?"
                className={INP + ' resize-none'} />
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] hover:bg-[#3b9bd5] text-white text-sm font-bold disabled:opacity-60 transition-colors">
              {saving ? 'Forwarding…' : 'Forward Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Main Page ──────────────────────────────────────────────────────────── */
export default function RenewalDeskPage() {
  const { user } = useAuth();

  // Daily log
  const [log, setLog]           = useState(null);
  const [calls, setCalls]       = useState(0);
  const [activity, setActivity] = useState({ action: '', note: '', time: '' });
  const [addingAct, setAddingAct] = useState(false);

  // Reminders
  const [reminders, setReminders]     = useState([]);
  const [reminderForm, setReminderForm] = useState({ title: '', note: '', dueDate: '', dueTime: '', customerName: '', customerPhone: '', priority: 'medium' });
  const [addingReminder, setAddingReminder] = useState(false);

  // Escalations
  const [escalations, setEscalations]   = useState([]);
  const [showEscModal, setShowEscModal] = useState(false);

  const loadLog = useCallback(async () => {
    try {
      const r = await api.get('/daily-logs/today');
      setLog(r.data.data);
      setCalls(r.data.data.callsAttended || 0);
    } catch {}
  }, []);

  const loadReminders = useCallback(async () => {
    try {
      const r = await api.get('/reminders', { params: { done: 'false' } });
      setReminders(r.data.data || []);
    } catch {}
  }, []);

  const loadEscalations = useCallback(async () => {
    try {
      const r = await api.get('/escalations', { params: { limit: 20 } });
      setEscalations(r.data.data || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadLog();
    loadReminders();
    loadEscalations();
  }, [loadLog, loadReminders, loadEscalations]);

  /* ── Daily Log handlers ── */
  const saveCalls = async () => {
    try {
      const r = await api.patch('/daily-logs/calls', { callsAttended: calls });
      setLog(r.data.data);
      toast.success('Call count updated!');
    } catch { toast.error('Failed'); }
  };

  const addActivity = async () => {
    if (!activity.action.trim()) return;
    setAddingAct(true);
    try {
      const r = await api.post('/daily-logs/activity', activity);
      setLog(r.data.data);
      setActivity({ action: '', note: '', time: '' });
      toast.success('Activity logged!');
    } catch { toast.error('Failed'); }
    finally { setAddingAct(false); }
  };

  const removeActivity = async (activityId) => {
    try {
      const r = await api.delete(`/daily-logs/activity/${activityId}`);
      setLog(r.data.data);
    } catch { toast.error('Failed'); }
  };

  /* ── Reminder handlers ── */
  const saveReminder = async e => {
    e.preventDefault();
    if (!reminderForm.title.trim()) return;
    if (reminderForm.dueDate && reminderForm.dueTime) {
      const now     = new Date();
      const todayS  = now.toISOString().slice(0,10);
      const nowTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
      if (reminderForm.dueDate < todayS || (reminderForm.dueDate === todayS && reminderForm.dueTime <= nowTime)) {
        toast.error('Cannot set a reminder in the past');
        return;
      }
    }
    try {
      await api.post('/reminders', reminderForm);
      setReminderForm({ title: '', note: '', dueDate: '', dueTime: '', customerName: '', customerPhone: '', priority: 'medium' });
      setAddingReminder(false);
      loadReminders();
      toast.success('Reminder added!');
    } catch { toast.error('Failed'); }
  };

  const markDone = async (id) => {
    try {
      await api.put(`/reminders/${id}`, { done: true });
      setReminders(r => r.filter(x => x._id !== id));
      toast.success('Done!');
    } catch { toast.error('Failed'); }
  };

  const deleteReminder = async (id) => {
    try {
      await api.delete(`/reminders/${id}`);
      setReminders(r => r.filter(x => x._id !== id));
    } catch { toast.error('Failed'); }
  };

  /* ── derived stats ── */
  const overdueReminders = reminders.filter(r => isOverdue(r.dueDate));
  const todayReminders   = reminders.filter(r => isToday(r.dueDate));
  const upcomingReminders = reminders.filter(r => r.dueDate && r.dueDate > todayStr());
  const noDateReminders  = reminders.filter(r => !r.dueDate);
  const pendingEsc       = escalations.filter(e => e.status === 'pending').length;

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dayLabel = now.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] rounded-2xl p-5 text-white">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="text-white/70 text-sm font-medium">{greeting},</div>
            <h1 className="text-2xl font-black mt-0.5">{user?.name?.split(' ')[0]} 👋</h1>
            <div className="text-white/60 text-sm mt-1">{dayLabel}</div>
          </div>
          <div className="flex gap-3 flex-wrap">
            <div className="bg-white/15 rounded-xl px-4 py-3 text-center">
              <div className="text-2xl font-black">{log?.callsAttended || 0}</div>
              <div className="text-white/70 text-xs mt-0.5">Calls Today</div>
            </div>
            <div className="bg-white/15 rounded-xl px-4 py-3 text-center">
              <div className="text-2xl font-black">{log?.activities?.length || 0}</div>
              <div className="text-white/70 text-xs mt-0.5">Activities</div>
            </div>
            <div className={`rounded-xl px-4 py-3 text-center ${overdueReminders.length > 0 ? 'bg-red-500/80' : 'bg-white/15'}`}>
              <div className="text-2xl font-black">{reminders.length}</div>
              <div className="text-white/70 text-xs mt-0.5">Reminders</div>
            </div>
            <div className={`rounded-xl px-4 py-3 text-center ${pendingEsc > 0 ? 'bg-amber-500/80' : 'bg-white/15'}`}>
              <div className="text-2xl font-black">{pendingEsc}</div>
              <div className="text-white/70 text-xs mt-0.5">Pending Tasks</div>
            </div>
          </div>
        </div>

        {/* Overdue alert */}
        {overdueReminders.length > 0 && (
          <div className="mt-3 bg-red-500/30 border border-red-300/40 rounded-xl px-4 py-2.5 flex items-center gap-2">
            <span className="text-lg">⚠️</span>
            <span className="text-sm font-bold">
              {overdueReminders.length} overdue reminder{overdueReminders.length > 1 ? 's' : ''} — scroll down to review
            </span>
          </div>
        )}

        {/* Quick links */}
        <div className="mt-3 flex gap-2 flex-wrap">
          <Link to="/admin/renewals" className="text-xs bg-white/20 hover:bg-white/30 text-white font-semibold px-3 py-1.5 rounded-lg transition-colors">
            🔁 View Renewals
          </Link>
          <button onClick={() => setShowEscModal(true)}
            className="text-xs bg-white/20 hover:bg-white/30 text-white font-semibold px-3 py-1.5 rounded-lg transition-colors">
            📋 Forward Task to Manager
          </button>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* ── Daily Log ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">📋</span>
              <div>
                <h2 className="font-black text-[#1a2d70] text-base">Daily Work Log</h2>
                <p className="text-xs text-gray-400">Track your calls and activities today</p>
              </div>
            </div>
          </div>
          <div className="p-5 space-y-4">

            {/* Call counter */}
            <div className="bg-[#1a2d70]/5 rounded-xl p-4">
              <label className="text-xs font-bold uppercase tracking-wider text-[#1a2d70] mb-2 block">Calls Attended Today</label>
              <div className="flex items-center gap-3">
                <button onClick={() => setCalls(c => Math.max(0, c - 1))}
                  className="w-9 h-9 rounded-full border-2 border-[#1a2d70]/20 text-[#1a2d70] font-black text-lg hover:bg-[#1a2d70] hover:text-white transition-all flex items-center justify-center">−</button>
                <input type="number" value={calls} min="0"
                  onChange={e => setCalls(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-20 text-center text-3xl font-black text-[#1a2d70] border-b-2 border-[#1a2d70]/30 focus:border-[#3b9bd5] focus:outline-none bg-transparent" />
                <button onClick={() => setCalls(c => c + 1)}
                  className="w-9 h-9 rounded-full border-2 border-[#1a2d70]/20 text-[#1a2d70] font-black text-lg hover:bg-[#1a2d70] hover:text-white transition-all flex items-center justify-center">+</button>
                <button onClick={saveCalls}
                  className="ml-auto text-sm bg-[#1a2d70] text-white px-4 py-2 rounded-xl hover:bg-[#3b9bd5] font-bold transition-colors">
                  Save
                </button>
              </div>
            </div>

            {/* Add activity */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Log Activity</label>
              <input type="text" placeholder="What did you do? (e.g. Called Ramesh — not interested)"
                value={activity.action} onChange={e => setActivity(a => ({ ...a, action: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && addActivity()}
                className={INP} />
              <div className="flex gap-2">
                <input type="text" placeholder="Extra note (optional)"
                  value={activity.note} onChange={e => setActivity(a => ({ ...a, note: e.target.value }))}
                  className={INP + ' flex-1'} />
                <input type="time" value={activity.time}
                  onChange={e => setActivity(a => ({ ...a, time: e.target.value }))}
                  className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]" />
                <button onClick={addActivity} disabled={!activity.action.trim() || addingAct}
                  className="text-sm bg-[#1a2d70] text-white px-4 py-2 rounded-xl hover:bg-[#3b9bd5] font-bold transition-colors disabled:opacity-50 whitespace-nowrap">
                  {addingAct ? '…' : '+ Log'}
                </button>
              </div>
            </div>

            {/* Activities list */}
            {(log?.activities?.length || 0) > 0 ? (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Today's Activities ({log.activities.length})
                </div>
                {log.activities.map(act => (
                  <div key={act._id} className="flex items-start gap-3 group">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-2 h-2 rounded-full bg-[#3b9bd5] mt-0.5"></div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-gray-800">{act.action}</div>
                      {act.note && <div className="text-xs text-gray-400 mt-0.5">{act.note}</div>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {act.time && <span className="text-xs text-gray-400">{act.time}</span>}
                      <button onClick={() => removeActivity(act._id)}
                        className="opacity-0 group-hover:opacity-100 text-red-300 hover:text-red-500 transition-all text-xs">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-400 text-sm">
                <div className="text-3xl mb-2">📝</div>
                No activities logged yet today
              </div>
            )}
          </div>
        </div>

        {/* ── Reminders ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">🔔</span>
              <div>
                <h2 className="font-black text-[#1a2d70] text-base">Reminders</h2>
                <p className="text-xs text-gray-400">{reminders.length} active reminder{reminders.length !== 1 ? 's' : ''}</p>
              </div>
            </div>
            <button onClick={() => setAddingReminder(v => !v)}
              className="text-xs bg-[#1a2d70] text-white px-3 py-1.5 rounded-lg hover:bg-[#3b9bd5] font-semibold transition-colors">
              {addingReminder ? 'Cancel' : '+ Add'}
            </button>
          </div>
          <div className="p-5 space-y-4">

            {/* Add reminder form */}
            {addingReminder && (
              <form onSubmit={saveReminder} className="bg-blue-50 rounded-xl p-4 space-y-3 border border-blue-100">
                <div className="text-xs font-bold text-[#1a2d70] uppercase tracking-wider mb-1">New Reminder</div>
                <input required value={reminderForm.title} onChange={e => setReminderForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Reminder title *" className={INP} autoFocus />
                <div className="grid grid-cols-2 gap-2">
                  <input value={reminderForm.customerName} onChange={e => setReminderForm(f => ({ ...f, customerName: e.target.value }))}
                    placeholder="Customer name" className={INP} />
                  <input value={reminderForm.customerPhone} onChange={e => setReminderForm(f => ({ ...f, customerPhone: e.target.value }))}
                    placeholder="Phone" className={INP} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="date" value={reminderForm.dueDate} onChange={e => setReminderForm(f => ({ ...f, dueDate: e.target.value }))}
                    min={todayStr()} className={INP} />
                  <TimePickerAMPM name="dueTime" value={reminderForm.dueTime}
                    onChange={e => setReminderForm(f => ({ ...f, dueTime: e.target.value }))} />
                  <select value={reminderForm.priority} onChange={e => setReminderForm(f => ({ ...f, priority: e.target.value }))} className={INP}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <textarea value={reminderForm.note} onChange={e => setReminderForm(f => ({ ...f, note: e.target.value }))}
                  placeholder="Note (optional)" rows={2} className={INP + ' resize-none'} />
                <button type="submit" className="w-full py-2 rounded-xl bg-[#1a2d70] text-white text-sm font-bold hover:bg-[#3b9bd5] transition-colors">
                  Save Reminder
                </button>
              </form>
            )}

            {/* Reminder lists */}
            {reminders.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <div className="text-3xl mb-2">✅</div>
                <p className="text-sm">No pending reminders</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {/* Overdue */}
                {overdueReminders.length > 0 && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-red-500 mb-2">⚠️ Overdue</div>
                    {overdueReminders.map(r => <ReminderRow key={r._id} r={r} onDone={markDone} onDelete={deleteReminder} />)}
                  </div>
                )}
                {/* Today */}
                {todayReminders.length > 0 && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-orange-500 mb-2">📅 Today</div>
                    {todayReminders.map(r => <ReminderRow key={r._id} r={r} onDone={markDone} onDelete={deleteReminder} />)}
                  </div>
                )}
                {/* Upcoming */}
                {upcomingReminders.length > 0 && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">📆 Upcoming</div>
                    {upcomingReminders.map(r => <ReminderRow key={r._id} r={r} onDone={markDone} onDelete={deleteReminder} />)}
                  </div>
                )}
                {/* No date */}
                {noDateReminders.length > 0 && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-2">📌 No Date Set</div>
                    {noDateReminders.map(r => <ReminderRow key={r._id} r={r} onDone={markDone} onDelete={deleteReminder} />)}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Escalations / Forwarded Tasks ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">📤</span>
            <div>
              <h2 className="font-black text-[#1a2d70] text-base">Forwarded Tasks</h2>
              <p className="text-xs text-gray-400">Tasks sent to manager / owner</p>
            </div>
          </div>
          <button onClick={() => setShowEscModal(true)}
            className="text-xs bg-[#1a2d70] text-white px-3 py-1.5 rounded-lg hover:bg-[#3b9bd5] font-semibold transition-colors">
            + Forward New Task
          </button>
        </div>
        <div className="p-5">
          {escalations.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <div className="text-3xl mb-2">📋</div>
              <p className="text-sm">No tasks forwarded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {escalations.map(esc => (
                <div key={esc._id} className={`rounded-xl border px-4 py-3 flex items-start gap-3 ${
                  esc.status === 'resolved' ? 'border-emerald-100 bg-emerald-50/50' :
                  esc.status === 'seen'     ? 'border-blue-100 bg-blue-50/30' :
                  'border-gray-100 bg-white'
                }`}>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full mt-0.5 flex-shrink-0 ${ESC_TYPE_COLORS[esc.type]}`}>
                    {ESC_TYPE_LABELS[esc.type]}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-gray-800">
                      {esc.customerName || '—'}
                      {esc.customerPhone && <span className="text-gray-400 font-normal ml-1.5 text-xs">{esc.customerPhone}</span>}
                      {esc.policyType && <span className="text-xs text-gray-400 ml-1">· {esc.policyType}</span>}
                    </div>
                    {esc.note && <div className="text-xs text-gray-500 mt-0.5">{esc.note}</div>}
                    {esc.resolvedNote && (
                      <div className="text-xs text-emerald-700 mt-1 bg-emerald-50 rounded px-2 py-1">
                        💬 Response: {esc.resolvedNote}
                      </div>
                    )}
                    <div className="text-xs text-gray-400 mt-1">
                      Sent to: {esc.toRole === 'all' ? 'Manager & Owner' : esc.toRole === 'manager' ? 'Manager' : 'Owner'}
                      · {new Date(esc.createdAt).toLocaleDateString('en-AU', { day:'2-digit', month:'short' })}
                    </div>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${
                    esc.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' :
                    esc.status === 'seen'     ? 'bg-blue-100 text-blue-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {esc.status === 'resolved' ? '✓ Resolved' : esc.status === 'seen' ? '👁 Seen' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showEscModal && (
        <EscalationModal
          onClose={() => setShowEscModal(false)}
          onSaved={() => { setShowEscModal(false); loadEscalations(); }}
        />
      )}
    </div>
  );
}

/* ── Reminder Row ───────────────────────────────────────────────────────── */
function ReminderRow({ r, onDone, onDelete }) {
  const overdue = isOverdue(r.dueDate);
  const today   = isToday(r.dueDate);
  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border group transition-all ${
      overdue ? 'border-red-200 bg-red-50'   :
      today   ? 'border-orange-200 bg-orange-50' :
      'border-gray-100 bg-gray-50'
    }`}>
      <button onClick={() => onDone(r._id)}
        className={`w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 transition-all hover:bg-emerald-100 ${
          overdue ? 'border-red-400' : today ? 'border-orange-400' : 'border-gray-300'
        }`}>
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-sm text-gray-800">{r.title}</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${PRIORITY_COLORS[r.priority]}`}>
            {r.priority}
          </span>
        </div>
        {r.customerName && (
          <div className="text-xs text-gray-500 mt-0.5">
            {r.customerName}{r.customerPhone && ` · ${r.customerPhone}`}
          </div>
        )}
        {r.note && <div className="text-xs text-gray-400 mt-0.5 italic">{r.note}</div>}
        {r.dueDate && (
          <div className={`text-xs mt-1 font-semibold ${overdue ? 'text-red-600' : today ? 'text-orange-600' : 'text-gray-400'}`}>
            {overdue ? '⚠️ Due ' : '📅 '}{fmtDate(r.dueDate)}{r.dueTime && ` at ${fmt12(r.dueTime)}`}
          </div>
        )}
      </div>
      <button onClick={() => onDelete(r._id)}
        className="opacity-0 group-hover:opacity-100 text-red-300 hover:text-red-500 transition-all text-sm flex-shrink-0">✕</button>
    </div>
  );
}
