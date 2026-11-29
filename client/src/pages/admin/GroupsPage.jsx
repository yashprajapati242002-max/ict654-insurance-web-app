import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DEPT_LABELS = {
  general: 'General', health: 'Health', motor_2w: 'Motorcycle', motor_4w: 'Car',
  gcv: 'Truck & Commercial', pa: 'Personal Accident', life: 'Life', term: 'Income', other: 'SME / Other',
};
const DEPT_UPLOAD_OPTIONS = [
  { value: 'general',  label: 'General / Group' },
  { value: 'health',   label: 'Private Health' },
  { value: 'motor_2w', label: 'Motor — Motorcycle' },
  { value: 'motor_4w', label: 'Motor — Car' },
  { value: 'gcv',      label: 'Truck & Commercial' },
  { value: 'pa',       label: 'Personal Accident' },
  { value: 'life',     label: 'Life Insurance' },
  { value: 'term',     label: 'Income Protection' },
  { value: 'other',    label: 'SME / Fire / Other' },
];
const DEPT_ICON = {
  general:'📁', health:'🏥', motor_2w:'🏍️', motor_4w:'🚗',
  gcv:'🚛', pa:'🛡️', life:'💚', term:'📋', other:'🏢',
};
const DEPT_COLORS = {
  health: 'bg-emerald-100 text-emerald-700',
  motor_2w: 'bg-blue-100 text-blue-700',
  motor_4w: 'bg-indigo-100 text-indigo-700',
  gcv: 'bg-violet-100 text-violet-700',
  pa: 'bg-orange-100 text-orange-700',
  life: 'bg-rose-100 text-rose-700',
  term: 'bg-pink-100 text-pink-700',
  other: 'bg-gray-100 text-gray-600',
};
const STATUS_COLORS = {
  active: 'bg-emerald-100 text-emerald-700',
  expired: 'bg-red-100 text-red-600',
  renewed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

function formatCurrency(n) {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000)   return `$${(n / 1000).toFixed(1)}K`;
  return `$${n}`;
}

function StatCard({ label, value, sub, color = 'text-[#1a2d70]' }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className={`text-2xl font-black ${color}`}>{value}</div>
      <div className="text-xs text-gray-500 font-medium mt-0.5">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

const TYPE_ICONS = { health:'🏥', motor_2w:'🏍️', motor_4w:'🚗', gcv:'🚛', pa:'🛡️', life:'💚', term:'📋', other:'🏢' };

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString('en-AU', { day:'2-digit', month:'short', year:'numeric' }) : '—';
}

function PolicyCard({ p }) {
  const today    = new Date();
  const daysLeft = Math.ceil((new Date(p.endDate) - today) / 86400000);
  const urgency  = p.status === 'active' && daysLeft <= 7 ? 'urgent'
                 : p.status === 'active' && daysLeft <= 30 ? 'warn' : 'normal';

  const borderColor = urgency === 'urgent' ? 'border-l-red-500'
                    : urgency === 'warn'   ? 'border-l-orange-400'
                    : p.status === 'active' ? 'border-l-emerald-400'
                    : 'border-l-gray-200';

  return (
    <div className={`bg-white rounded-xl border border-gray-100 border-l-4 ${borderColor} shadow-sm p-4`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-lg">{TYPE_ICONS[p.type] || '📄'}</span>
          <span className="font-bold text-[#1a2d70] text-sm">{DEPT_LABELS[p.type] || p.type}</span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[p.status]}`}>
            {p.status?.toUpperCase()}
          </span>
          {p.status === 'active' && daysLeft <= 30 && daysLeft > 0 && (
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${daysLeft <= 7 ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
              {daysLeft}d left
            </span>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          <div className="font-black text-[#1a2d70] text-base">{formatCurrency(p.premium)}</div>
          <div className="text-xs text-gray-400">premium</div>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <div className="w-6 h-6 bg-[#1a2d70]/10 rounded-full flex items-center justify-center text-[#1a2d70] text-xs font-bold flex-shrink-0">
          {p.customerId?.name?.[0] || '?'}
        </div>
        <span className="font-semibold text-gray-800 text-sm">{p.customerId?.name || '—'}</span>
        {p.customerId?.phone && <span className="text-xs text-gray-400">· {p.customerId.phone}</span>}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-16 flex-shrink-0">Company</span>
          <span className="font-semibold text-gray-700 truncate">{p.company}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-16 flex-shrink-0">Policy No.</span>
          <span className="font-mono font-semibold text-gray-700 truncate">{p.policyNumber}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-16 flex-shrink-0">Start</span>
          <span className="text-gray-700">{fmtDate(p.startDate)}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-gray-400 w-16 flex-shrink-0">Expires</span>
          <span className={`font-semibold ${urgency === 'urgent' ? 'text-red-600' : urgency === 'warn' ? 'text-orange-500' : 'text-gray-700'}`}>
            {fmtDate(p.endDate)}
          </span>
        </div>
        {p.sumInsured > 0 && (
          <div className="flex gap-1.5">
            <span className="text-gray-400 w-16 flex-shrink-0">Sum Insured</span>
            <span className="font-semibold text-gray-700">{formatCurrency(p.sumInsured)}</span>
          </div>
        )}
        {p.agentName && (
          <div className="flex gap-1.5">
            <span className="text-gray-400 w-16 flex-shrink-0">Agent</span>
            <span className="text-gray-700 truncate">{p.agentName}</span>
          </div>
        )}
      </div>

      {p.vehicleNumber && (
        <div className="mt-2 flex items-center gap-2 bg-blue-50 rounded-lg px-3 py-1.5">
          <span className="text-base">🚗</span>
          <span className="text-xs text-gray-500">Vehicle:</span>
          <span className="font-mono font-bold text-[#1a2d70] text-sm">{p.vehicleNumber}</span>
        </div>
      )}
      {p.notes && (
        <div className="mt-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-2 py-1.5 italic">{p.notes}</div>
      )}
      {p.documents?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {p.documents.map(d => (
            <a key={d._id} href={d.url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs bg-[#3b9bd5]/10 text-[#1a2d70] hover:bg-[#3b9bd5]/20 px-2 py-1 rounded-lg transition-colors">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              {d.name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Group Documents Tab ─────────────────────────────────────────────── */
function GroupDocsTab({ code, policies = [] }) {
  const [docs, setDocs]             = useState([]);
  const [byDept, setByDept]         = useState({});
  const [loading, setLoading]       = useState(true);
  const [uploading, setUploading]   = useState(false);
  const [filterDept, setFilterDept] = useState('all');
  // staged: [{ id, file, name, dept, policyId, status: 'pending'|'uploading'|'done'|'error' }]
  const [staged, setStaged]         = useState([]);
  const fileRef                     = useRef();

  const fetchDocs = useCallback(() => {
    setLoading(true);
    api.get(`/groups/${code}/documents`)
      .then(r => { setDocs(r.data.data || []); setByDept(r.data.byDept || {}); })
      .catch(() => toast.error('Failed to load documents'))
      .finally(() => setLoading(false));
  }, [code]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  // Add files to staging list
  const handleFilePick = (e) => {
    const picked = Array.from(e.target.files).map(f => ({
      id:       Math.random().toString(36).slice(2),
      file:     f,
      name:     f.name.replace(/\.[^/.]+$/, ''),
      dept:     'general',
      policyId: '',
      status:   'pending',
    }));
    setStaged(prev => [...prev, ...picked]);
    e.target.value = '';
  };

  // Update a field on a staged item
  const updateStaged = (id, field, value) => {
    setStaged(prev => prev.map(item => {
      if (item.id !== id) return item;
      // Auto-set dept when policy is chosen
      if (field === 'policyId' && value) {
        const pol = policies.find(p => p._id === value);
        if (pol) {
          const deptVal = DEPT_UPLOAD_OPTIONS.find(o => o.value === pol.type) ? pol.type : 'general';
          return { ...item, policyId: value, dept: deptVal };
        }
      }
      return { ...item, [field]: value };
    }));
  };

  const removeStaged = (id) => setStaged(prev => prev.filter(item => item.id !== id));

  // Upload all staged files
  const handleUploadAll = async () => {
    const pending = staged.filter(s => s.status === 'pending');
    if (!pending.length) return;
    setUploading(true);

    for (const item of pending) {
      setStaged(prev => prev.map(s => s.id === item.id ? { ...s, status: 'uploading' } : s));
      try {
        const fd = new FormData();
        fd.append('file',    item.file);
        fd.append('name',    item.name || item.file.name);
        fd.append('dept',    item.dept);
        if (item.policyId) fd.append('policyId', item.policyId);
        await api.post(`/groups/${code}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        setStaged(prev => prev.map(s => s.id === item.id ? { ...s, status: 'done' } : s));
      } catch {
        setStaged(prev => prev.map(s => s.id === item.id ? { ...s, status: 'error' } : s));
      }
    }

    setUploading(false);
    const doneCount = staged.filter(s => s.status === 'pending').length;
    toast.success(`${doneCount} document${doneCount !== 1 ? 's' : ''} uploaded`);
    // Remove done items after a short delay
    setTimeout(() => setStaged(prev => prev.filter(s => s.status !== 'done')), 1200);
    fetchDocs();
  };

  const handleDelete = async (docId, docName) => {
    if (!confirm(`Delete "${docName}"?`)) return;
    try {
      await api.delete(`/groups/${code}/documents/${docId}`);
      toast.success('Deleted');
      fetchDocs();
    } catch { toast.error('Delete failed'); }
  };

  const deptOrder = ['general','health','motor_2w','motor_4w','gcv','pa','life','term','other'];
  const displayDocs = filterDept === 'all' ? docs : (byDept[filterDept] || []);
  const deptCounts  = {};
  docs.forEach(d => { deptCounts[d.dept] = (deptCounts[d.dept] || 0) + 1; });

  const sortedPolicies = [...policies].sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (a.status !== 'active' && b.status === 'active') return 1;
    return (a.type || '').localeCompare(b.type || '');
  });

  const pendingCount = staged.filter(s => s.status === 'pending').length;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">

      {/* ── Upload Zone ── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-[#1a2d70] text-sm flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
            Upload Documents
          </h3>
          {staged.length > 0 && (
            <button onClick={() => setStaged([])} className="text-xs text-gray-400 hover:text-red-500 transition-colors">
              Clear all
            </button>
          )}
        </div>

        {/* Pick files button */}
        <label className="flex items-center justify-center gap-3 border-2 border-dashed border-[#3b9bd5]/40 rounded-xl py-5 px-4 cursor-pointer hover:border-[#3b9bd5] hover:bg-[#3b9bd5]/5 transition-all group">
          <input ref={fileRef} type="file" accept=".pdf,image/*" multiple onChange={handleFilePick} className="hidden" />
          <svg className="w-6 h-6 text-[#3b9bd5] group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
          </svg>
          <div className="text-center">
            <p className="text-sm font-semibold text-[#1a2d70]">Click to pick files</p>
            <p className="text-xs text-gray-400 mt-0.5">PDF or images · multiple files at once</p>
          </div>
        </label>

        {/* Staged files list */}
        {staged.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {staged.length} file{staged.length !== 1 ? 's' : ''} ready — assign department &amp; policy for each
            </p>
            <div className="space-y-2">
              {staged.map(item => {
                const isPdf = item.file.name.toLowerCase().endsWith('.pdf');
                return (
                  <div key={item.id}
                    className={`rounded-xl border px-3 py-3 transition-all ${
                      item.status === 'done'     ? 'border-emerald-200 bg-emerald-50' :
                      item.status === 'error'    ? 'border-red-200 bg-red-50' :
                      item.status === 'uploading'? 'border-[#3b9bd5]/40 bg-[#3b9bd5]/5' :
                      'border-gray-200 bg-gray-50'
                    }`}>
                    {/* File row top: icon + name input + remove */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${isPdf ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                        {isPdf ? 'PDF' : 'IMG'}
                      </div>
                      <input
                        type="text"
                        value={item.name}
                        onChange={e => updateStaged(item.id, 'name', e.target.value)}
                        placeholder="Document name"
                        disabled={item.status !== 'pending'}
                        className="flex-1 text-sm font-medium bg-transparent border-b border-gray-300 focus:border-[#3b9bd5] focus:outline-none px-1 py-0.5 disabled:opacity-60"
                      />
                      {/* Status indicator */}
                      {item.status === 'uploading' && (
                        <svg className="w-4 h-4 animate-spin text-[#3b9bd5] flex-shrink-0" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                      )}
                      {item.status === 'done' && (
                        <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/></svg>
                      )}
                      {item.status === 'error' && (
                        <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                      )}
                      {item.status === 'pending' && (
                        <button onClick={() => removeStaged(item.id)}
                          className="p-1 rounded text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                        </button>
                      )}
                    </div>

                    {/* Dept + Policy selectors */}
                    {item.status === 'pending' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                        <select value={item.dept} onChange={e => updateStaged(item.id, 'dept', e.target.value)}
                          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-[#3b9bd5] focus:border-[#3b9bd5]">
                          {DEPT_UPLOAD_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        <select value={item.policyId} onChange={e => updateStaged(item.id, 'policyId', e.target.value)}
                          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-[#3b9bd5] focus:border-[#3b9bd5]">
                          <option value="">— Group level —</option>
                          {sortedPolicies.filter(p => p.status === 'active').map(p => (
                            <option key={p._id} value={p._id}>
                              🟢 {DEPT_LABELS[p.type]} · {p.policyNumber || p.company} · {p.customerId?.name}
                            </option>
                          ))}
                          {sortedPolicies.filter(p => p.status !== 'active').map(p => (
                            <option key={p._id} value={p._id}>
                              🔴 [{p.status?.toUpperCase()}] {DEPT_LABELS[p.type]} · {p.policyNumber || p.company} · {p.customerId?.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {(item.status === 'done' || item.status === 'uploading') && (
                      <p className="text-xs mt-1 font-medium text-gray-500">
                        {DEPT_ICON[item.dept]} {DEPT_LABELS[item.dept]}
                        {item.policyId && ` · linked to policy`}
                        {item.status === 'done' && <span className="text-emerald-600 ml-2">Uploaded ✓</span>}
                      </p>
                    )}
                    {item.status === 'error' && (
                      <p className="text-xs mt-1 text-red-500 font-medium">Upload failed — <button onClick={() => updateStaged(item.id, 'status', 'pending')} className="underline">retry</button></p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Upload all button */}
            {pendingCount > 0 && (
              <button onClick={handleUploadAll} disabled={uploading}
                className="w-full mt-1 bg-[#1a2d70] hover:bg-[#3b9bd5] text-white font-bold text-sm py-2.5 rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {uploading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                    Uploading…
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
                    Upload {pendingCount} File{pendingCount !== 1 ? 's' : ''}
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dept filter chips */}
      {docs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setFilterDept('all')}
            className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-colors ${filterDept === 'all' ? 'bg-[#1a2d70] text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-[#3b9bd5]'}`}>
            All ({docs.length})
          </button>
          {deptOrder.filter(d => deptCounts[d]).map(d => (
            <button key={d} onClick={() => setFilterDept(d)}
              className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1 ${filterDept === d ? 'bg-[#1a2d70] text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-[#3b9bd5]'}`}>
              <span>{DEPT_ICON[d]}</span>
              {DEPT_LABELS[d]} ({deptCounts[d]})
            </button>
          ))}
        </div>
      )}

      {/* Document list */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-8 h-8 border-4 border-[#1a2d70] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : docs.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <div className="text-4xl mb-3">📂</div>
          <p className="font-medium">No documents yet</p>
          <p className="text-sm mt-1">Upload policy PDFs, KYC, claim forms etc. for this group</p>
        </div>
      ) : filterDept === 'all' ? (
        deptOrder.filter(d => byDept[d]?.length).map(d => (
          <div key={d} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#1a2d70]/5 border-b border-gray-100">
              <span className="text-base">{DEPT_ICON[d]}</span>
              <span className="font-bold text-[#1a2d70] text-sm">{DEPT_LABELS[d]}</span>
              <span className="text-xs text-gray-400 ml-auto">{byDept[d].length} file{byDept[d].length !== 1 ? 's' : ''}</span>
            </div>
            <div className="divide-y divide-gray-50">
              {byDept[d].map(doc => <DocRow key={doc._id} doc={doc} onDelete={handleDelete} />)}
            </div>
          </div>
        ))
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="divide-y divide-gray-50">
            {displayDocs.map(doc => <DocRow key={doc._id} doc={doc} onDelete={handleDelete} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function DocRow({ doc, onDelete }) {
  const ext = doc.url?.split('.').pop()?.toLowerCase();
  const isPdf = ext === 'pdf' || doc.url?.includes('/raw/');
  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors group">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${isPdf ? 'bg-red-50' : 'bg-blue-50'}`}>
        {isPdf
          ? <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          : <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        }
      </div>
      <div className="flex-1 min-w-0">
        <a href={doc.url} target="_blank" rel="noopener noreferrer"
          className="font-semibold text-sm text-[#1a2d70] hover:text-[#3b9bd5] truncate block transition-colors">
          {doc.name}
        </a>
        <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5 flex-wrap">
          <span className="flex items-center gap-1">{DEPT_ICON[doc.dept]}{DEPT_LABELS[doc.dept]}</span>
          {doc.policyId && (
            <>
              <span>·</span>
              <span className={`font-semibold px-1.5 py-0.5 rounded text-[10px] ${doc.policyId.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-50 text-red-500'}`}>
                {doc.policyId.status === 'expired' ? '🔴 ' : '🟢 '}
                {DEPT_LABELS[doc.policyId.type] || doc.policyId.type} · {doc.policyId.policyNumber || doc.policyId.company}
              </span>
            </>
          )}
          {doc.uploadedBy?.name && <><span>·</span><span>{doc.uploadedBy.name}</span></>}
          <span>·</span>
          <span>{new Date(doc.createdAt).toLocaleDateString('en-AU', { day:'2-digit', month:'short', year:'numeric' })}</span>
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <a href={doc.url} target="_blank" rel="noopener noreferrer"
          className="p-1.5 rounded-lg text-[#3b9bd5] hover:bg-[#3b9bd5]/10 transition-colors" title="Open">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
        </a>
        <button onClick={() => onDelete(doc._id, doc.name)}
          className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors" title="Delete">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        </button>
      </div>
    </div>
  );
}

/* ─── Group Detail Panel ──────────────────────────────────────────────── */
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
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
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

/* ── Add Member Modal ──────────────────────────────────────────────────── */
function AddMemberModal({ groupCode, onClose, onAdded }) {
  const [query, setQuery]       = useState('');
  const [results, setResults]   = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving]     = useState(null);
  const timerRef                = useRef(null);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await api.get('/customers', { params: { search: query, limit: 10 } });
        setResults(r.data.data || []);
      } catch { setResults([]); }
      finally { setSearching(false); }
    }, 300);
  }, [query]);

  const addMember = async (customer) => {
    setSaving(customer._id);
    try {
      await api.put(`/customers/${customer._id}`, { ...customer, groupCode });
      toast.success(`${customer.name} added to ${groupCode}`);
      onAdded();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(null); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-white font-black text-base">Add Member to {groupCode}</h2>
            <p className="text-white/60 text-xs mt-0.5">Search existing customers to add</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <div className="p-4 space-y-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z"/>
            </svg>
            <input autoFocus type="text" placeholder="Search by name or phone…"
              value={query} onChange={e => setQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]" />
            {searching && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-[#1a2d70] border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          {results.length > 0 ? (
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {results.map(c => (
                <div key={c._id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-100 hover:border-[#3b9bd5]/40 hover:bg-[#3b9bd5]/5 transition-all">
                  <div className="w-8 h-8 bg-[#1a2d70]/10 rounded-full flex items-center justify-center text-[#1a2d70] text-xs font-bold flex-shrink-0">
                    {c.name?.[0] || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-gray-800 truncate">{c.name}</div>
                    <div className="text-xs text-gray-400 flex items-center gap-2">
                      <span>{c.phone}</span>
                      {c.groupCode && <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-mono text-[10px]">{c.groupCode}</span>}
                    </div>
                  </div>
                  <button onClick={() => addMember(c)} disabled={saving === c._id}
                    className="text-xs bg-[#1a2d70] text-white px-3 py-1.5 rounded-lg hover:bg-[#3b9bd5] font-semibold transition-colors disabled:opacity-60 flex-shrink-0">
                    {saving === c._id ? '…' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
          ) : query.trim() && !searching ? (
            <div className="text-center py-6 text-gray-400 text-sm">No customers found for "{query}"</div>
          ) : !query.trim() ? (
            <div className="text-center py-6 text-gray-400 text-sm">Type a name or phone number to search</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function GroupDetailPanel({ code, onClose }) {
  const [data, setData]               = useState(null);
  const [loading, setLoading]         = useState(true);
  const [activeTab, setActiveTab]     = useState('all');
  const [showMembers, setShowMembers] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [policySearch, setPolicySearch]   = useState('');

  const fetchGroup = useCallback(() => {
    setLoading(true);
    api.get(`/groups/${code}`)
      .then(r => setData(r.data.data))
      .catch(() => toast.error('Failed to load group details'))
      .finally(() => setLoading(false));
  }, [code]);

  useEffect(() => {
    setActiveTab('all');
    setShowMembers(false);
    setPolicySearch('');
    fetchGroup();
  }, [fetchGroup]);

  const allPolicies = data?.policies || [];
  const policyTabs = [
    { key: 'all',    label: 'All',       count: allPolicies.length },
    { key: 'health', label: 'Health',    count: data?.byType?.health?.length || 0 },
    { key: 'motor',  label: 'Motor',     count: (data?.byType?.motor_2w?.length||0)+(data?.byType?.motor_4w?.length||0)+(data?.byType?.gcv?.length||0) },
    { key: 'pa',     label: 'PA',        count: data?.byType?.pa?.length || 0 },
    { key: 'life',   label: 'Life/Income', count: (data?.byType?.life?.length||0)+(data?.byType?.term?.length||0) },
    { key: 'other',  label: 'Other',     count: data?.byType?.other?.length || 0 },
  ].filter(t => t.count > 0 || t.key === 'all');

  const tabFiltered = activeTab === 'all'   ? allPolicies
    : activeTab === 'motor' ? allPolicies.filter(p => ['motor_2w','motor_4w','gcv'].includes(p.type))
    : activeTab === 'life'  ? allPolicies.filter(p => ['life','term'].includes(p.type))
    : allPolicies.filter(p => p.type === activeTab);

  const displayPolicies = policySearch.trim()
    ? (() => {
        const esc = policySearch.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re  = new RegExp(`\\b${esc}`, 'i');
        return tabFiltered.filter(p =>
          re.test(p.customerId?.name || '') ||
          re.test(p.company || '') ||
          re.test(p.policyNumber || '') ||
          (p.vehicleNumber || '').toLowerCase().includes(policySearch.trim().toLowerCase())
        );
      })()
    : tabFiltered;

  const mainTabs = [
    { key: 'policies',  label: 'Policies',  icon: '📋' },
    { key: 'documents', label: 'Documents', icon: '📂' },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-stretch justify-end"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-2xl bg-gray-50 h-full flex flex-col shadow-2xl overflow-hidden">

        {/* ── Header ── */}
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] text-white px-5 py-4 flex-shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-white/60 uppercase tracking-widest font-bold">Group Code</div>
              <h2 className="text-2xl font-black mt-0.5">{code}</h2>
            </div>
            {data && (
              <div className="flex gap-4 text-center">
                <div><div className="text-xl font-black">{data.summary.policyCount}</div><div className="text-xs text-white/60">Policies</div></div>
                <div><div className="text-xl font-black">{data.summary.activePolicies}</div><div className="text-xs text-white/60">Active</div></div>
                <div><div className="text-xl font-black">{formatCurrency(data.summary.totalPremium)}</div><div className="text-xs text-white/60">Premium</div></div>
              </div>
            )}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button onClick={() => setShowAddMember(true)}
                className="flex items-center gap-1.5 text-xs bg-white/15 hover:bg-white/25 text-white font-bold px-3 py-1.5 rounded-lg transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
                Add Member
              </button>
              <button onClick={onClose} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          </div>

          {/* Members collapsible strip */}
          {data && (
            <button onClick={() => setShowMembers(v => !v)}
              className="mt-3 w-full flex items-center justify-between bg-white/10 hover:bg-white/20 rounded-xl px-3 py-2 transition-colors text-left">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-white/70 uppercase tracking-wider">
                  {data.summary.memberCount} {data.summary.memberCount === 1 ? 'Member' : 'Members'}
                </span>
                <div className="flex -space-x-1">
                  {data.members.slice(0, 6).map(m => (
                    <div key={m._id} title={m.name}
                      className="w-5 h-5 bg-white/30 border border-white/50 rounded-full flex items-center justify-center text-white text-[10px] font-bold">
                      {m.name[0]}
                    </div>
                  ))}
                  {data.members.length > 6 && (
                    <div className="w-5 h-5 bg-white/20 border border-white/50 rounded-full flex items-center justify-center text-white text-[10px]">
                      +{data.members.length - 6}
                    </div>
                  )}
                </div>
              </div>
              <svg className={`w-4 h-4 text-white/60 transition-transform flex-shrink-0 ${showMembers ? 'rotate-180' : ''}`}
                fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
          )}
          {showMembers && data && (
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {data.members.map(m => (
                <div key={m._id} className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2">
                  <div className="w-7 h-7 bg-white/20 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{m.name[0]}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate">{m.name}</div>
                    <div className="text-xs text-white/60">{m.phone}</div>
                  </div>
                  <button onClick={() => setEditingMember(m)} title="Edit member"
                    className="text-white/40 hover:text-white transition-colors flex-shrink-0 p-1 rounded hover:bg-white/15">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Main tab switcher: Policies | Documents */}
          <div className="flex gap-1 mt-3">
            {mainTabs.map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key === 'policies' ? 'all' : 'docs')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-bold transition-all ${
                  (t.key === 'policies' && activeTab !== 'docs') || (t.key === 'documents' && activeTab === 'docs')
                    ? 'bg-white text-[#1a2d70] shadow'
                    : 'bg-white/15 text-white/80 hover:bg-white/25'
                }`}>
                <span>{t.icon}</span>{t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#1a2d70] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : activeTab === 'docs' ? (
          data ? <GroupDocsTab code={code} policies={data.policies} /> : null
        ) : data ? (
          <>
            {/* Policy search */}
            <div className="px-4 pt-3 flex-shrink-0">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z"/>
                </svg>
                <input type="text" placeholder="Search by member, company, policy no…"
                  value={policySearch} onChange={e => setPolicySearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]" />
                {policySearch && (
                  <button onClick={() => setPolicySearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-lg leading-none">×</button>
                )}
              </div>
            </div>

            {/* Dept tabs */}
            <div className="flex gap-0.5 px-4 pt-2 pb-0 overflow-x-auto flex-shrink-0 bg-gray-50">
              {policyTabs.map(t => (
                <button key={t.key} onClick={() => setActiveTab(t.key)}
                  className={`px-3.5 py-2 rounded-t-xl text-sm font-semibold whitespace-nowrap transition-all border-b-2 ${
                    activeTab === t.key
                      ? 'bg-white border-[#1a2d70] text-[#1a2d70] shadow-sm'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}>
                  {t.label}
                  <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${activeTab === t.key ? 'bg-[#1a2d70]/10 text-[#1a2d70]' : 'bg-gray-100 text-gray-400'}`}>
                    {t.count}
                  </span>
                </button>
              ))}
            </div>
            {/* Policy cards */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {displayPolicies.length === 0 ? (
                <div className="text-center text-gray-400 py-12">No policies in this category</div>
              ) : displayPolicies.map(p => <PolicyCard key={p._id} p={p} />)}
            </div>
          </>
        ) : null}
      </div>

      {editingMember && (
        <EditCustomerModal
          customerId={editingMember._id}
          onClose={() => setEditingMember(null)}
          onSaved={updated => {
            setData(d => d ? {
              ...d,
              members: d.members.map(m => m._id === updated._id ? { ...m, ...updated } : m),
            } : d);
            setEditingMember(null);
          }}
        />
      )}
      {showAddMember && (
        <AddMemberModal
          groupCode={code}
          onClose={() => setShowAddMember(false)}
          onAdded={() => { setShowAddMember(false); fetchGroup(); }}
        />
      )}
    </div>
  );
}

/* ─── Groups Filter Chips ─────────────────────────────────────────────── */
const DEPT_FILTERS = [
  { key: '',       label: 'All Groups',  icon: '🏠' },
  { key: 'health', label: 'Health',      icon: '🏥' },
  { key: 'motor',  label: 'Motor',       icon: '🚗' },
  { key: 'pa',     label: 'PA',          icon: '🛡️' },
  { key: 'life',   label: 'Life & Income', icon: '💚' },
  { key: 'gcv',    label: 'Truck',         icon: '🚛' },
  { key: 'other',  label: 'SME / Other', icon: '🏢' },
];

/* ── Edit Group Modal (rename group code) ───────────────────────────────── */
function EditGroupModal({ group, onClose, onSaved }) {
  const [newCode, setNewCode] = useState(group._id);
  const [saving, setSaving]   = useState(false);
  const inp = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5] font-mono uppercase';

  const submit = async e => {
    e.preventDefault();
    const code = newCode.trim().toUpperCase();
    if (!code) return toast.error('Group code required');
    if (code === group._id) return onClose();
    setSaving(true);
    try {
      await api.put(`/groups/${group._id}`, { newCode: code });
      toast.success(`Renamed ${group._id} → ${code}`);
      onSaved();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-5 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <h2 className="text-white font-black text-base">Edit Group</h2>
            <p className="text-white/60 text-xs mt-0.5">{group.memberCount} members · {group.policyCount} policies</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Current Code</label>
            <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-500">{group._id}</div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">New Group Code *</label>
            <input value={newCode} onChange={e => setNewCode(e.target.value.toUpperCase())}
              required autoFocus className={inp} placeholder="e.g. BKP2" />
            <p className="text-xs text-gray-400 mt-1">All {group.memberCount} members will be moved to the new code.</p>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[#1a2d70] text-white text-sm font-bold disabled:opacity-60">
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function GroupsPage() {
  const [groups, setGroups]         = useState([]);
  const [stats, setStats]           = useState(null);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal]           = useState(0);
  const [selectedCode, setSelectedCode] = useState(null);
  const [editGroup, setEditGroup]       = useState(null);
  const LIMIT = 50;

  const fetchStats = useCallback(() => {
    api.get('/groups/stats').then(r => setStats(r.data.data)).catch(() => {});
  }, []);

  const fetchGroups = useCallback(() => {
    setLoading(true);
    const params = { page, limit: LIMIT };
    if (search)     params.search = search;
    if (deptFilter) params.dept   = deptFilter;
    api.get('/groups', { params })
      .then(r => {
        setGroups(r.data.data || []);
        setTotalPages(r.data.pages || 1);
        setTotal(r.data.total || 0);
      })
      .catch(() => toast.error('Failed to load groups'))
      .finally(() => setLoading(false));
  }, [page, search, deptFilter]);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchGroups(); }, [fetchGroups]);

  const handleSearch = e => { setSearch(e.target.value); setPage(1); };
  const handleDeptFilter = key => { setDeptFilter(key); setPage(1); };

  const handleDeleteGroup = async (code, memberCount, e) => {
    e.stopPropagation();
    if (!confirm(`Delete group "${code}"?\nThis will remove the group code from all ${memberCount} member(s). Their policies and data will remain.`)) return;
    try {
      await api.delete(`/groups/${code}`);
      toast.success(`Group ${code} deleted`);
      fetchGroups();
      fetchStats();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const deptMap = {};
  (stats?.deptStats || []).forEach(d => { deptMap[d._id] = d; });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#1a2d70]">Family Groups</h1>
          <p className="text-gray-500 text-sm mt-0.5">All {total} groups — each group represents a family with multiple policies</p>
        </div>
      </div>

      {/* Stats Row */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <StatCard label="Total Groups"    value={stats.totalGroups?.toLocaleString()} color="text-[#1a2d70]" />
          <StatCard label="Health Policies" value={(deptMap.health?.count || 0).toLocaleString()} sub={formatCurrency(deptMap.health?.premium || 0)} color="text-emerald-600" />
          <StatCard label="Motor 2W"        value={(deptMap.motor_2w?.count || 0).toLocaleString()} sub={formatCurrency(deptMap.motor_2w?.premium || 0)} color="text-blue-600" />
          <StatCard label="Motor 4W"        value={(deptMap.motor_4w?.count || 0).toLocaleString()} sub={formatCurrency(deptMap.motor_4w?.premium || 0)} color="text-indigo-600" />
          <StatCard label="Truck"             value={(deptMap.gcv?.count || 0).toLocaleString()} sub={formatCurrency(deptMap.gcv?.premium || 0)} color="text-violet-600" />
          <StatCard label="PA / Life / Other" value={((deptMap.pa?.count||0)+(deptMap.life?.count||0)+(deptMap.term?.count||0)+(deptMap.other?.count||0)).toLocaleString()} color="text-orange-600" />
        </div>
      )}

      {/* Search + Filter */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-3">
        {/* Search row */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
            </svg>
            <input type="text" placeholder="Search by group code or member name…" value={search} onChange={handleSearch}
              className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5]" />
            {search && (
              <button onClick={() => { setSearch(''); setPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-lg leading-none">×</button>
            )}
          </div>
          <div className="text-sm text-gray-500 flex-shrink-0">{total} groups</div>
        </div>

        {/* Dept filter chips */}
        <div className="flex flex-wrap gap-2">
          {DEPT_FILTERS.map(f => (
            <button key={f.key} onClick={() => handleDeptFilter(f.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                deptFilter === f.key
                  ? 'bg-[#1a2d70] text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              <span>{f.icon}</span>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1a2d70]/5 border-b border-gray-100">
                <th className="text-left px-4 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Group Code</th>
                <th className="text-left px-4 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Family Head</th>
                <th className="text-center px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Members</th>
                <th className="text-center px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Policies</th>
                <th className="text-center px-3 py-3 font-bold text-emerald-600 text-xs uppercase tracking-wider">Health</th>
                <th className="text-center px-3 py-3 font-bold text-blue-600 text-xs uppercase tracking-wider">Motor</th>
                <th className="text-center px-3 py-3 font-bold text-orange-600 text-xs uppercase tracking-wider">PA</th>
                <th className="text-center px-3 py-3 font-bold text-rose-600 text-xs uppercase tracking-wider">Life</th>
                <th className="text-right px-4 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Premium</th>
                <th className="text-center px-3 py-3 font-bold text-[#1a2d70] text-xs uppercase tracking-wider">Active</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 11 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded"></div></td>
                    ))}
                  </tr>
                ))
              ) : groups.length === 0 ? (
                <tr><td colSpan={11} className="text-center text-gray-400 py-12">
                  {search || deptFilter ? 'No groups match your search / filter' : 'No groups found'}
                </td></tr>
              ) : groups.map(g => (
                <tr key={g._id} onClick={() => setSelectedCode(g._id)}
                  className="hover:bg-[#1a2d70]/3 cursor-pointer transition-colors group">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-[#1a2d70] group-hover:text-[#3b9bd5] transition-colors">{g._id}</span>
                      {g._id === 'XXX' && (
                        <span className="text-[10px] bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded-full">unassigned</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800 truncate max-w-[140px]">{g.headName}</div>
                    <div className="text-xs text-gray-400">{g.primaryPhone}</div>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className="bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold px-2 py-0.5 rounded-full">{g.memberCount}</span>
                  </td>
                  <td className="px-3 py-3 text-center font-semibold text-gray-700">{g.policyCount}</td>
                  <td className="px-3 py-3 text-center">
                    {g.healthCount > 0 ? <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full">{g.healthCount}</span> : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {(g.motor2wCount + g.motor4wCount + g.gcvCount) > 0 ? (
                      <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">{g.motor2wCount + g.motor4wCount + g.gcvCount}</span>
                    ) : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {g.paCount > 0 ? <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5 rounded-full">{g.paCount}</span> : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {g.lifeCount > 0 ? <span className="bg-rose-100 text-rose-700 text-xs font-bold px-2 py-0.5 rounded-full">{g.lifeCount}</span> : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#1a2d70]">{formatCurrency(g.totalPremium)}</td>
                  <td className="px-3 py-3 text-center">
                    {g.activePolicies > 0
                      ? <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full">{g.activePolicies}</span>
                      : <span className="bg-red-50 text-red-400 text-xs font-bold px-2 py-0.5 rounded-full">{g.expiredPolicies} exp</span>
                    }
                  </td>
                  <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={e => { e.stopPropagation(); setEditGroup(g); }}
                        className="text-xs text-[#1a2d70] border border-[#1a2d70]/20 px-2.5 py-1.5 rounded-lg hover:bg-[#1a2d70]/5 font-semibold">
                        Edit
                      </button>
                      <button onClick={e => handleDeleteGroup(g._id, g.memberCount, e)}
                        className="text-xs text-red-400 hover:text-red-600 px-2 py-1.5">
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <div className="text-xs text-gray-500">Page {page} of {totalPages} — {total} groups</div>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                Prev
              </button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Panel */}
      {selectedCode && <GroupDetailPanel code={selectedCode} onClose={() => setSelectedCode(null)} />}

      {/* Edit Group Modal */}
      {editGroup && (
        <EditGroupModal
          group={editGroup}
          onClose={() => setEditGroup(null)}
          onSaved={() => { setEditGroup(null); fetchGroups(); fetchStats(); }}
        />
      )}
    </div>
  );
}
