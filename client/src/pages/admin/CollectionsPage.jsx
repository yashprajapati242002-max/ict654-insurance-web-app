import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { formatDate, formatCurrency, POLICY_TYPE_LABELS, PAYMENT_MODE_LABELS } from '../../utils/helpers';

const STATUS_COLORS = { pending: 'bg-yellow-100 text-yellow-700', received: 'bg-green-100 text-green-700', partial: 'bg-blue-100 text-blue-700', overdue: 'bg-red-100 text-red-700' };
const INIT_FORM = { customerId: '', policyId: '', amount: '', dueAmount: '', mode: 'card', date: new Date().toISOString().slice(0, 10), status: 'received', reference: '', notes: '' };

export default function CollectionsPage() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(INIT_FORM);
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [customerPolicies, setCustomerPolicies] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [cols, sum] = await Promise.all([
        api.get('/collections', { params: { status: filterStatus || undefined } }),
        api.get('/collections/summary'),
      ]);
      setCollections(cols.data.data);
      setTotal(cols.data.total);
      setSummary(sum.data.data);
    } catch {
      toast.error('Failed to load collections');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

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

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/collections', form);
      toast.success('Collection recorded!');
      setShowForm(false);
      setForm(INIT_FORM);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.put(`/collections/${id}`, { status });
      toast.success('Status updated');
      fetchData();
    } catch {
      toast.error('Failed to update');
    }
  };

  return (
    <div className="space-y-5 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-800">Collections</h1>
          <p className="text-gray-500 text-sm">Track premium collections and payments</p>
        </div>
        <button onClick={() => { setShowForm(true); fetchCustomers(); }} className="btn-primary flex items-center gap-2">
          ➕ Record Payment
        </button>
      </div>

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="card text-center">
            <div className="text-2xl font-heading font-bold text-green-600">{formatCurrency(summary.collectedThisMonth?.total || 0)}</div>
            <div className="text-sm text-gray-500 mt-1">Collected This Month</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-heading font-bold text-brand-700">{summary.collectedThisMonth?.count || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Payments This Month</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-heading font-bold text-amber-600">{summary.pendingCount || 0}</div>
            <div className="text-sm text-gray-500 mt-1">Pending Collections</div>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="card p-4 flex gap-2 flex-wrap">
        {['', 'pending', 'received', 'partial', 'overdue'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filterStatus === s ? 'bg-brand-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-brand-700 border-t-transparent rounded-full animate-spin"></div></div>
        ) : collections.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-3">💰</div>
            <p>No collections found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Customer', 'Policy', 'Amount', 'Mode', 'Date', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {collections.map(c => (
                  <tr key={c._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{c.customerId?.name}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{c.policyId?.policyNumber}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-green-700">{formatCurrency(c.amount)}</td>
                    <td className="px-4 py-3 text-xs text-gray-600 capitalize">{PAYMENT_MODE_LABELS[c.mode] || c.mode}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(c.date)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[c.status]}`}>{c.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      {c.status !== 'received' && (
                        <button onClick={() => handleUpdateStatus(c._id, 'received')}
                          className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded font-medium hover:bg-green-100">
                          ✓ Mark Received
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-heading font-bold text-xl text-brand-800">Record Payment</h2>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <form onSubmit={handleSave} className="space-y-4">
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
                    {customerPolicies.map(p => <option key={p._id} value={p._id}>{POLICY_TYPE_LABELS[p.type]} · {p.policyNumber} · Premium: ${p.premium}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Amount Received ($) *</label>
                    <input type="number" className="input-field" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required />
                  </div>
                  <div>
                    <label className="label">Due Amount ($)</label>
                    <input type="number" className="input-field" value={form.dueAmount} onChange={e => setForm({...form, dueAmount: e.target.value})} />
                  </div>
                  <div>
                    <label className="label">Payment Mode *</label>
                    <select className="input-field" value={form.mode} onChange={e => setForm({...form, mode: e.target.value})} required>
                      <option value="card">Card</option>
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="bpay">BPAY</option>
                      <option value="direct_debit">Direct debit</option>
                      <option value="cash">Cash</option>
                      <option value="cheque">Cheque</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Date *</label>
                    <input type="date" className="input-field" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required />
                  </div>
                  <div>
                    <label className="label">Status</label>
                    <select className="input-field" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                      <option value="received">Received</option>
                      <option value="pending">Pending</option>
                      <option value="partial">Partial</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Reference / Cheque #</label>
                    <input className="input-field" value={form.reference} onChange={e => setForm({...form, reference: e.target.value})} placeholder="Optional" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving...' : 'Record Payment'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
