import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { formatDate, POLICY_TYPE_LABELS } from '../../utils/helpers';

const STATUS_FLOW = ['submitted', 'under_review', 'approved', 'rejected', 'settled'];
const STATUS_COLORS_MAP = {
  submitted: 'bg-blue-100 text-blue-700',
  under_review: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  settled: 'bg-purple-100 text-purple-700',
};
const INIT_FORM = { customerId: '', policyId: '', claimType: '', dateOfClaim: '', claimAmount: '', status: 'submitted' };

export default function ClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(INIT_FORM);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [customers, setCustomers] = useState([]);
  const [customerPolicies, setCustomerPolicies] = useState([]);

  const fetchClaims = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/claims', { params: { status: filterStatus || undefined } });
      setClaims(res.data.data);
      setTotal(res.data.total);
    } catch {
      toast.error('Failed to load claims');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchClaims(); }, [fetchClaims]);

  const fetchCustomers = async () => {
    const res = await api.get('/customers', { params: { limit: 100 } });
    setCustomers(res.data.data);
  };

  const handleCustomerChange = async (customerId) => {
    setForm({...form, customerId, policyId: ''});
    if (customerId) {
      const res = await api.get('/policies', { params: { customerId } });
      setCustomerPolicies(res.data.data);
    }
  };

  const handleAddClaim = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/claims', form);
      toast.success('Claim logged successfully!');
      setShowForm(false);
      setForm(INIT_FORM);
      fetchClaims();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to log claim');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateClaim = async (claimId) => {
    try {
      await api.put(`/claims/${claimId}`, { status: newStatus || undefined, note: note || undefined });
      toast.success('Claim updated');
      setSelected(null);
      setNote('');
      setNewStatus('');
      fetchClaims();
    } catch {
      toast.error('Failed to update claim');
    }
  };

  return (
    <div className="space-y-5 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-800">Claims</h1>
          <p className="text-gray-500 text-sm">{total} total claims</p>
        </div>
        <button onClick={() => { setShowForm(true); fetchCustomers(); }} className="btn-primary flex items-center gap-2">
          ➕ Log Claim
        </button>
      </div>

      {/* Filter */}
      <div className="card p-4 flex gap-2 flex-wrap">
        {['', ...STATUS_FLOW].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filterStatus === s ? 'bg-brand-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {s ? s.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'All Status'}
          </button>
        ))}
      </div>

      {/* Claims List */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-brand-700 border-t-transparent rounded-full animate-spin"></div></div>
        ) : claims.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-3">🏥</div>
            <p>No claims found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {claims.map(claim => (
              <div key={claim._id} className="p-4 hover:bg-gray-50 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-gray-800">{claim.customerId?.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS_MAP[claim.status]}`}>
                        {claim.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 space-x-3">
                      <span>📋 {POLICY_TYPE_LABELS[claim.policyId?.type]} · {claim.policyId?.company}</span>
                      <span>🏷️ {claim.claimType}</span>
                      <span>📅 {formatDate(claim.dateOfClaim)}</span>
                      {claim.claimAmount && <span>💰 ${claim.claimAmount?.toLocaleString()}</span>}
                    </div>
                    {claim.notes?.length > 0 && (
                      <div className="mt-2 text-xs text-gray-500 bg-gray-50 rounded p-2">
                        Latest note: {claim.notes[claim.notes.length - 1]?.text}
                      </div>
                    )}
                  </div>
                  <button onClick={() => { setSelected(claim); setNewStatus(claim.status); }}
                    className="text-xs bg-brand-50 text-brand-700 px-3 py-1.5 rounded-lg hover:bg-brand-100 font-medium flex-shrink-0">
                    Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Log Claim Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-heading font-bold text-xl text-brand-800">Log New Claim</h2>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <form onSubmit={handleAddClaim} className="space-y-4">
                <div>
                  <label className="label">Customer *</label>
                  <select className="input-field" value={form.customerId} onChange={e => handleCustomerChange(e.target.value)} required>
                    <option value="">Select customer...</option>
                    {customers.map(c => <option key={c._id} value={c._id}>{c.name} · {c.phone}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Policy *</label>
                  <select className="input-field" value={form.policyId} onChange={e => setForm({...form, policyId: e.target.value})} required disabled={!form.customerId}>
                    <option value="">Select policy...</option>
                    {customerPolicies.map(p => <option key={p._id} value={p._id}>{POLICY_TYPE_LABELS[p.type]} · {p.policyNumber} · {p.company}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Claim Type *</label>
                    <input className="input-field" value={form.claimType} onChange={e => setForm({...form, claimType: e.target.value})} required placeholder="e.g. Hospitalization" />
                  </div>
                  <div>
                    <label className="label">Date of Claim *</label>
                    <input type="date" className="input-field" value={form.dateOfClaim} onChange={e => setForm({...form, dateOfClaim: e.target.value})} required />
                  </div>
                  <div>
                    <label className="label">Claim Amount ($)</label>
                    <input type="number" className="input-field" value={form.claimAmount} onChange={e => setForm({...form, claimAmount: e.target.value})} />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving...' : 'Log Claim'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Update Claim Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-heading font-bold text-xl text-brand-800">Update Claim</h2>
                <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="label">Update Status</label>
                  <select className="input-field" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                    {STATUS_FLOW.map(s => <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Add Note</label>
                  <textarea className="input-field" rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note or update..." />
                </div>
                {selected.notes?.length > 0 && (
                  <div>
                    <p className="label">Previous Notes</p>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {selected.notes.map((n, i) => <div key={i} className="text-xs bg-gray-50 p-2 rounded">{n.text}</div>)}
                    </div>
                  </div>
                )}
                <div className="flex gap-3">
                  <button onClick={() => setSelected(null)} className="btn-outline flex-1">Cancel</button>
                  <button onClick={() => handleUpdateClaim(selected._id)} className="btn-primary flex-1">Update Claim</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
