import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { formatDate } from '../../utils/helpers';

const ROLES = [
  { value: 'owner', label: 'Owner', desc: 'Full access to everything' },
  { value: 'manager', label: 'Manager', desc: 'All views, reports, cross-sell' },
  { value: 'renewal_employee', label: 'Renewal Staff', desc: 'Renewals and customers' },
  { value: 'collection_employee', label: 'Collection Staff', desc: 'Collections and payments' },
  { value: 'claim_employee', label: 'Claim Staff', desc: 'Claims management' },
];

const ROLE_COLORS = {
  owner: 'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  renewal_employee: 'bg-green-100 text-green-700',
  collection_employee: 'bg-yellow-100 text-yellow-700',
  claim_employee: 'bg-red-100 text-red-700',
};

const strong = pw => pw.length >= 10 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
const WEAK = 'Password must be at least 10 characters and include a letter and a number';

const INIT_FORM = { name: '', email: '', password: '', role: 'renewal_employee' };

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showReset, setShowReset] = useState(null);
  const [form, setForm] = useState(INIT_FORM);
  const [resetPwd, setResetPwd] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const res = await api.get('/staff');
      setStaff(res.data.data);
    } catch {
      toast.error('Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!strong(form.password)) return toast.error(WEAK);
    setSaving(true);
    try {
      await api.post('/staff', form);
      toast.success('Staff member added!');
      setShowForm(false);
      setForm(INIT_FORM);
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add staff');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await api.put(`/staff/${member._id}`, { name: member.name, role: member.role, isActive: !member.isActive });
      toast.success(`Account ${member.isActive ? 'deactivated' : 'activated'}`);
      fetchStaff();
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleResetPassword = async () => {
    if (!strong(resetPwd || '')) return toast.error(WEAK);
    try {
      await api.put(`/staff/${showReset._id}/reset-password`, { password: resetPwd });
      toast.success('Password reset successfully');
      setShowReset(null);
      setResetPwd('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/staff/${deleteId}`);
      toast.success('Staff member deleted');
      setDeleteId(null);
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="space-y-5 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-800">Staff Management</h1>
          <p className="text-gray-500 text-sm">{staff.length} team members</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          ➕ Add Staff
        </button>
      </div>

      {/* Role Info */}
      <div className="card">
        <h2 className="font-heading font-semibold text-brand-800 mb-3">Role Permissions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ROLES.map(r => (
            <div key={r.value} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${ROLE_COLORS[r.value]}`}>{r.label}</span>
              <span className="text-xs text-gray-500">{r.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Staff List */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-brand-700 border-t-transparent rounded-full animate-spin"></div></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Name', 'Email', 'Role', 'Last Login', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {staff.map(member => (
                  <tr key={member._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-brand-700 rounded-full flex items-center justify-center text-white font-bold text-sm">{member.name[0]}</div>
                        <span className="font-medium text-sm text-gray-800">{member.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{member.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[member.role]}`}>
                        {ROLES.find(r => r.value === member.role)?.label || member.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{member.lastLogin ? formatDate(member.lastLogin) : 'Never'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${member.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => handleToggleActive(member)} className={`text-xs px-2 py-1 rounded font-medium ${member.isActive ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}>
                          {member.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button onClick={() => { setShowReset(member); setResetPwd(''); }} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded font-medium hover:bg-blue-100">
                          Reset Pwd
                        </button>
                        <button onClick={() => setDeleteId(member._id)} className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded font-medium hover:bg-red-100">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-heading font-bold text-xl text-brand-800">Add Staff Member</h2>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="label">Full Name *</label>
                  <input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input type="email" className="input-field" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
                </div>
                <div>
                  <label className="label">Password *</label>
                  <input type="password" className="input-field" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required placeholder="10+ characters, letters and a number" />
                </div>
                <div>
                  <label className="label">Role *</label>
                  <select className="input-field" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                    {ROLES.map(r => <option key={r.value} value={r.value}>{r.label} — {r.desc}</option>)}
                  </select>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Adding...' : 'Add Staff'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showReset && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-heading font-bold text-xl text-brand-800 mb-4">Reset Password</h2>
            <p className="text-gray-500 text-sm mb-4">Reset password for <strong>{showReset.name}</strong></p>
            <div className="space-y-4">
              <div>
                <label className="label">New Password *</label>
                <input type="password" className="input-field" value={resetPwd} onChange={e => setResetPwd(e.target.value)} placeholder="10+ characters, letters and a number" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowReset(null)} className="btn-outline flex-1">Cancel</button>
                <button onClick={handleResetPassword} className="btn-primary flex-1">Reset</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="text-5xl mb-4">⚠️</div>
            <h3 className="font-heading font-bold text-lg mb-2">Delete Staff Member?</h3>
            <p className="text-gray-500 text-sm mb-6">This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 btn-outline">Cancel</button>
              <button onClick={handleDelete} className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-red-700">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
