import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { formatDate, formatCurrency, getDaysLeft, POLICY_TYPE_LABELS, POLICY_TYPE_ICONS, STATUS_COLORS, generateWhatsAppMessage, COMPANIES, toInternational } from '../../utils/helpers';
import ConsentPanel from '../../components/admin/ConsentPanel';

const TYPES = ['health','motor_2w','motor_4w','gcv','pa','life','term','other'];
const INIT_POLICY = { type:'', company:'', policyNumber:'', premium:'', startDate:'', endDate:'', sumInsured:'', vehicleNumber:'', agentName:'', notes:'' };

function DocRow({ doc, policyId, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const handleDelete = async () => {
    if (!confirm(`Delete document "${doc.name}"?`)) return;
    setDeleting(true);
    try {
      await api.delete(`/policies/${policyId}/documents/${doc._id}`);
      toast.success('Document deleted');
      onDeleted();
    } catch { toast.error('Failed to delete'); }
    finally { setDeleting(false); }
  };
  return (
    <div className="flex items-center justify-between gap-2 bg-[#1a2d70]/5 rounded-lg px-3 py-1.5 text-xs">
      <a href={doc.url} target="_blank" rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-[#1a2d70] hover:text-[#3b9bd5] font-medium min-w-0 truncate">
        <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span className="truncate">{doc.name}</span>
      </a>
      <button onClick={handleDelete} disabled={deleting}
        className="text-red-400 hover:text-red-600 ml-2 flex-shrink-0 disabled:opacity-40">
        {deleting ? '...' : '✕'}
      </button>
    </div>
  );
}

function UploadDocForm({ policyId, onUploaded }) {
  const [file, setFile]   = useState(null);
  const [name, setName]   = useState('');
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef();

  const handleUpload = async () => {
    if (!file) return toast.error('Select a file first');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('name', name || file.name);
      await api.post(`/policies/${policyId}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Document uploaded');
      setFile(null); setName('');
      if (inputRef.current) inputRef.current.value = '';
      onUploaded();
    } catch (err) { toast.error(err.response?.data?.message || 'Upload failed'); }
    finally { setUploading(false); }
  };

  return (
    <div className="mt-2 flex flex-wrap gap-2 items-end">
      <input ref={inputRef} type="file" accept=".pdf,image/*" onChange={e => setFile(e.target.files[0])}
        className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 file:mr-2 file:text-xs file:bg-[#1a2d70]/10 file:text-[#1a2d70] file:border-0 file:rounded file:px-2 file:py-0.5" />
      <input type="text" placeholder="Label (optional)" value={name} onChange={e => setName(e.target.value)}
        className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 w-36 focus:outline-none focus:ring-1 focus:ring-[#3b9bd5]" />
      <button onClick={handleUpload} disabled={uploading || !file}
        className="text-xs bg-[#1a2d70] text-white px-3 py-1.5 rounded-lg hover:bg-[#3b9bd5] transition-colors disabled:opacity-50">
        {uploading ? 'Uploading...' : 'Upload'}
      </button>
    </div>
  );
}

export default function CustomerDetailPage() {
  const { id } = useParams();
  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [showPolicyForm, setShowPolicyForm] = useState(false);
  const [editPolicy, setEditPolicy]   = useState(null);
  const [policyForm, setPolicyForm]   = useState(INIT_POLICY);
  const [pdfFile, setPdfFile]         = useState(null);
  const [saving, setSaving]           = useState(false);
  const [deleteId, setDeleteId]       = useState(null);
  const [uploadingDocFor, setUploadingDocFor] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [editCustForm, setEditCustForm] = useState({});
  const [editCustSaving, setEditCustSaving] = useState(false);

  const fetchData = async () => {
    try {
      const res = await api.get(`/customers/${id}`);
      setData(res.data.data);
    } catch { toast.error('Failed to load customer'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [id]);

  const openNewPolicy = () => { setPolicyForm(INIT_POLICY); setEditPolicy(null); setPdfFile(null); setShowPolicyForm(true); };
  const openEditPolicy = (policy) => {
    setPolicyForm({
      type: policy.type, company: policy.company, policyNumber: policy.policyNumber,
      premium: policy.premium, startDate: policy.startDate?.slice(0,10),
      endDate: policy.endDate?.slice(0,10), sumInsured: policy.sumInsured || '',
      vehicleNumber: policy.vehicleNumber || '', agentName: policy.agentName || '',
      notes: policy.notes || '',
    });
    setEditPolicy(policy); setPdfFile(null); setShowPolicyForm(true);
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries({ ...policyForm, customerId: id }).forEach(([k, v]) => {
        if (v !== '' && v !== undefined) formData.append(k, v);
      });
      if (pdfFile) formData.append('pdf', pdfFile);
      if (editPolicy) {
        await api.put(`/policies/${editPolicy._id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Policy updated!');
      } else {
        await api.post('/policies', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Policy added!');
      }
      setShowPolicyForm(false);
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save policy'); }
    finally { setSaving(false); }
  };

  const handleDeletePolicy = async () => {
    try {
      await api.delete(`/policies/${deleteId}`);
      toast.success('Policy deleted');
      setDeleteId(null); fetchData();
    } catch { toast.error('Failed to delete policy'); }
  };

  const handleMarkRenewed = async (policyId) => {
    try {
      await api.patch(`/policies/${policyId}/renew`);
      toast.success('Marked as renewed');
      fetchData();
    } catch { toast.error('Failed to update'); }
  };

  const openEditCustomer = () => {
    const { policies: _p, ...cust } = data;
    setEditCustForm({
      name:      cust.name      || '',
      phone:     cust.phone     || '',
      email:     cust.email     || '',
      dob:       cust.dob       ? cust.dob.slice(0,10) : '',
      address:   cust.address   || '',
      groupCode: cust.groupCode || '',
      notes:     cust.notes     || '',
    });
    setEditingCustomer(true);
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (!editCustForm.name || !editCustForm.phone) return toast.error('Name and phone required');
    setEditCustSaving(true);
    try {
      await api.put(`/customers/${id}`, editCustForm);
      toast.success('Customer updated');
      setEditingCustomer(false);
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    finally { setEditCustSaving(false); }
  };

  const handleSendReminder = async (policyId) => {
    try {
      await api.post(`/policies/${policyId}/remind`);
      toast.success('Renewal reminder sent!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to send reminder'); }
  };

  if (loading) return (
    <div className="flex justify-center py-12">
      <div className="w-8 h-8 border-4 border-[#1a2d70] border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
  if (!data) return <div className="text-center py-12 text-gray-400">Customer not found</div>;

  const { policies = [], ...customer } = data;
  const motorTypes = ['motor_2w','motor_4w','gcv'];

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        <Link to="/admin/customers" className="text-[#1a2d70] hover:text-[#3b9bd5] text-sm">← Back to Customers</Link>
        <div className="flex-1 min-w-0">
          <h1 className="font-heading font-bold text-2xl text-[#1a2d70]">{customer.name}</h1>
          <p className="text-gray-500 text-sm">{customer.phone}{customer.email ? ` · ${customer.email}` : ''}{customer.groupCode ? ` · Group: ${customer.groupCode}` : ''}</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/admin/groups`} onClick={() => {}}
            className="hidden sm:flex items-center gap-1 text-xs bg-[#1a2d70]/10 text-[#1a2d70] px-3 py-1.5 rounded-lg hover:bg-[#1a2d70]/20 transition-colors font-medium">
            🏠 {customer.groupCode || 'Group'}
          </Link>
          <button onClick={openEditCustomer}
            className="text-xs bg-[#1a2d70]/10 text-[#1a2d70] px-3 py-2 rounded-lg hover:bg-[#1a2d70]/20 font-semibold transition-colors">
            ✏️ Edit Details
          </button>
          <a href={`https://wa.me/${toInternational(customer.phone)}`} target="_blank" rel="noopener noreferrer"
            className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-600 transition-all">
            💬 WhatsApp
          </a>
        </div>
      </div>

      {/* Customer Info */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-heading font-semibold text-[#1a2d70] mb-4">Customer Details</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          {[
            ['Phone', customer.phone],
            ['Email', customer.email || '—'],
            ['DOB', formatDate(customer.dob)],
            ['Address', customer.address || '—'],
          ].map(([label, val]) => (
            <div key={label}>
              <div className="text-gray-400 text-xs mb-1">{label}</div>
              <div className="font-medium text-gray-700">{val}</div>
            </div>
          ))}
        </div>
        {customer.notes && <div className="mt-4 p-3 bg-[#3b9bd5]/10 rounded-lg text-sm text-[#1a2d70]">📝 {customer.notes}</div>}
        {customer.phones?.length > 1 && (
          <div className="mt-4 text-xs text-gray-500">
            <span className="font-semibold text-gray-600">All numbers on file: </span>
            {customer.phones.map((p) => (p.valid ? p.display : `${p.raw} (check)`)).join(' · ')}
          </div>
        )}
        {customer.flags?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">{customer.flags.map((f) => <span key={f} className="text-[11px] font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">⚠ {f}</span>)}</div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ConsentPanel customerId={customer._id} />
        <section className="card">
          <h2 className="font-heading font-bold text-[#1a2d70]">👪 Same group ({customer.relatives?.length || 0})</h2>
          {customer.relatives?.length ? (
            <ul className="mt-3 space-y-1 text-sm">
              {customer.relatives.map((r) => <li key={r._id}><Link className="text-[#1a2d70] hover:underline" to={`/admin/customers/${r._id}`}>{r.name}</Link> <span className="text-xs text-gray-400">{r.phone}</span></li>)}
            </ul>
          ) : <p className="text-sm text-gray-400 mt-3">No one else shares this group code.</p>}
        </section>
      </div>

      {/* Policies */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-heading font-semibold text-[#1a2d70]">Policies ({policies.length})</h2>
            {policies.length > 0 && (
              <p className="text-xs text-gray-400 mt-0.5">
                {policies.filter(p => p.status === 'active').length} active · {policies.filter(p => p.status === 'expired').length} expired
                {' '}· Total premium: {formatCurrency(policies.reduce((s, p) => s + (p.premium || 0), 0))}
              </p>
            )}
          </div>
          <button onClick={openNewPolicy}
            className="bg-[#1a2d70] text-white text-sm px-4 py-2 rounded-lg hover:bg-[#3b9bd5] transition-colors font-semibold">
            + Add Policy
          </button>
        </div>

        {policies.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <div className="text-3xl mb-2">📋</div>
            <p>No policies yet. Add the first one!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {policies.map(policy => {
              const days = getDaysLeft(policy.endDate);
              const urgency = days <= 7 ? 'urgent' : days <= 15 ? 'soon' : days <= 30 ? 'upcoming' : 'normal';
              const isMotor = motorTypes.includes(policy.type);
              const showDocs = uploadingDocFor === policy._id;
              return (
                <div key={policy._id}
                  className={`border-l-4 rounded-xl bg-gray-50 overflow-hidden ${urgency === 'urgent' ? 'border-red-500' : urgency === 'soon' ? 'border-yellow-500' : urgency === 'upcoming' ? 'border-[#3b9bd5]' : 'border-gray-200'}`}>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        {/* Title row */}
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className="text-lg">{POLICY_TYPE_ICONS[policy.type]}</span>
                          <span className="font-bold text-[#1a2d70]">{POLICY_TYPE_LABELS[policy.type] || policy.type}</span>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[policy.status]}`}>{policy.status?.toUpperCase()}</span>
                          {policy.status === 'active' && days <= 30 && days > 0 && (
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${urgency === 'urgent' ? 'bg-red-100 text-red-600' : urgency === 'soon' ? 'bg-yellow-100 text-yellow-700' : 'bg-[#3b9bd5]/15 text-[#1a2d70]'}`}>
                              {days}d left
                            </span>
                          )}
                        </div>

                        {/* Details grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-xs text-gray-600">
                          <div><span className="text-gray-400">Company:</span> <strong>{policy.company}</strong></div>
                          <div><span className="text-gray-400">Policy #:</span> <strong className="font-mono">{policy.policyNumber}</strong></div>
                          <div><span className="text-gray-400">Premium:</span> <strong className="text-[#1a2d70]">{formatCurrency(policy.premium)}</strong></div>
                          {policy.sumInsured > 0 && <div><span className="text-gray-400">Sum Insured:</span> <strong>{formatCurrency(policy.sumInsured)}</strong></div>}
                          <div><span className="text-gray-400">Start:</span> {formatDate(policy.startDate)}</div>
                          <div><span className="text-gray-400">Expires:</span> {formatDate(policy.endDate)}</div>
                          {isMotor && policy.vehicleNumber && <div><span className="text-gray-400">Vehicle:</span> <strong className="font-mono">{policy.vehicleNumber}</strong></div>}
                          {policy.agentName && <div><span className="text-gray-400">Agent:</span> {policy.agentName}</div>}
                        </div>

                        {/* Documents */}
                        {policy.documents?.length > 0 && (
                          <div className="mt-3 space-y-1">
                            <div className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-1">Documents</div>
                            {policy.documents.map(d => (
                              <DocRow key={d._id} doc={d} policyId={policy._id} onDeleted={fetchData} />
                            ))}
                          </div>
                        )}

                        {/* Upload area */}
                        {showDocs && (
                          <UploadDocForm policyId={policy._id} onUploaded={() => { fetchData(); }} />
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-col gap-1.5 flex-shrink-0">
                        <button onClick={() => openEditPolicy(policy)}
                          className="text-xs bg-[#1a2d70]/10 text-[#1a2d70] px-3 py-1.5 rounded-lg hover:bg-[#1a2d70]/20 font-medium">
                          Edit
                        </button>
                        <button onClick={() => setUploadingDocFor(showDocs ? null : policy._id)}
                          className={`text-xs px-3 py-1.5 rounded-lg font-medium ${showDocs ? 'bg-[#3b9bd5] text-white' : 'bg-[#3b9bd5]/15 text-[#1a2d70] hover:bg-[#3b9bd5]/25'}`}>
                          📎 Docs {policy.documents?.length > 0 ? `(${policy.documents.length})` : ''}
                        </button>
                        {policy.status === 'active' && (
                          <button onClick={() => handleMarkRenewed(policy._id)}
                            className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-100 font-medium">
                            ✓ Renewed
                          </button>
                        )}
                        {policy.status === 'active' && (
                          <button onClick={() => handleSendReminder(policy._id)}
                            className="text-xs bg-[#3b9bd5]/10 text-[#1a2d70] px-3 py-1.5 rounded-lg hover:bg-[#3b9bd5]/20 font-medium">
                            📧 Remind
                          </button>
                        )}
                        <a href={generateWhatsAppMessage(customer, policy)} target="_blank" rel="noopener noreferrer"
                          className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-lg hover:bg-green-100 font-medium text-center">
                          💬 WA
                        </a>
                        {policy.pdfUrl && (
                          <a href={policy.pdfUrl} target="_blank" rel="noopener noreferrer"
                            className="text-xs bg-purple-50 text-purple-700 px-3 py-1.5 rounded-lg hover:bg-purple-100 font-medium text-center">
                            📄 PDF
                          </a>
                        )}
                        <button onClick={() => setDeleteId(policy._id)}
                          className="text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-100 font-medium">
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Policy Form Modal */}
      {showPolicyForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-heading font-bold text-xl text-[#1a2d70]">{editPolicy ? 'Edit Policy' : 'Add Policy'}</h2>
                <button onClick={() => setShowPolicyForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <form onSubmit={handleSavePolicy} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Policy Type *</label>
                    <select className="input-field" value={policyForm.type} onChange={e => setPolicyForm({...policyForm, type: e.target.value})} required>
                      <option value="">Select...</option>
                      {TYPES.map(t => <option key={t} value={t}>{POLICY_TYPE_LABELS[t] || t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Company *</label>
                    <select className="input-field" value={policyForm.company} onChange={e => setPolicyForm({...policyForm, company: e.target.value})} required>
                      <option value="">Select...</option>
                      {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="label">Policy Number *</label>
                    <input className="input-field" value={policyForm.policyNumber} onChange={e => setPolicyForm({...policyForm, policyNumber: e.target.value})} required placeholder="e.g. MPL-HLTH-12345" />
                  </div>
                  <div>
                    <label className="label">Premium ($) *</label>
                    <input type="number" className="input-field" value={policyForm.premium} onChange={e => setPolicyForm({...policyForm, premium: e.target.value})} required />
                  </div>
                  <div>
                    <label className="label">Sum Insured ($)</label>
                    <input type="number" className="input-field" value={policyForm.sumInsured} onChange={e => setPolicyForm({...policyForm, sumInsured: e.target.value})} />
                  </div>
                  <div>
                    <label className="label">Start Date *</label>
                    <input type="date" className="input-field" value={policyForm.startDate} onChange={e => setPolicyForm({...policyForm, startDate: e.target.value})} required />
                  </div>
                  <div>
                    <label className="label">End Date *</label>
                    <input type="date" className="input-field" value={policyForm.endDate} onChange={e => setPolicyForm({...policyForm, endDate: e.target.value})} required />
                  </div>
                  {['motor_2w','motor_4w','gcv'].includes(policyForm.type) && (
                    <div className="col-span-2">
                      <label className="label">Vehicle Number</label>
                      <input className="input-field font-mono uppercase" value={policyForm.vehicleNumber} onChange={e => setPolicyForm({...policyForm, vehicleNumber: e.target.value.toUpperCase()})} placeholder="e.g. MH12AB1234" />
                    </div>
                  )}
                  <div className="col-span-2">
                    <label className="label">Agent Name</label>
                    <input className="input-field" value={policyForm.agentName} onChange={e => setPolicyForm({...policyForm, agentName: e.target.value})} placeholder="Agent or broker name" />
                  </div>
                  <div className="col-span-2">
                    <label className="label">Policy PDF (optional)</label>
                    <input type="file" accept=".pdf,image/*" className="input-field text-sm" onChange={e => setPdfFile(e.target.files[0])} />
                    {editPolicy?.pdfUrl && <p className="text-xs text-emerald-600 mt-1">✓ PDF already uploaded. Upload new to replace.</p>}
                  </div>
                  <div className="col-span-2">
                    <label className="label">Notes</label>
                    <textarea className="input-field" rows={2} value={policyForm.notes} onChange={e => setPolicyForm({...policyForm, notes: e.target.value})} />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowPolicyForm(false)}
                    className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold hover:bg-gray-50">
                    Cancel
                  </button>
                  <button type="submit"
                    className="flex-1 bg-[#1a2d70] text-white py-2.5 rounded-xl font-semibold hover:bg-[#3b9bd5] transition-colors disabled:opacity-50"
                    disabled={saving}>
                    {saving ? 'Saving...' : 'Save Policy'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => e.target===e.currentTarget && setEditingCustomer(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] px-6 py-4 flex items-center justify-between">
              <h2 className="text-white font-black text-lg">Edit Customer</h2>
              <button onClick={() => setEditingCustomer(false)} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xl">×</button>
            </div>
            <form onSubmit={handleSaveCustomer} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">Full Name *</label>
                  <input className="input-field" value={editCustForm.name} onChange={e => setEditCustForm(f => ({...f, name: e.target.value}))} required placeholder="Customer full name" />
                </div>
                <div>
                  <label className="label">Phone *</label>
                  <input className="input-field" value={editCustForm.phone} onChange={e => setEditCustForm(f => ({...f, phone: e.target.value}))} required placeholder="Mobile number" />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input type="email" className="input-field" value={editCustForm.email} onChange={e => setEditCustForm(f => ({...f, email: e.target.value}))} placeholder="Email address" />
                </div>
                <div>
                  <label className="label">Date of Birth</label>
                  <input type="date" className="input-field" value={editCustForm.dob} onChange={e => setEditCustForm(f => ({...f, dob: e.target.value}))} />
                </div>
                <div>
                  <label className="label">Group Code</label>
                  <input className="input-field font-mono uppercase" value={editCustForm.groupCode} onChange={e => setEditCustForm(f => ({...f, groupCode: e.target.value.toUpperCase()}))} placeholder="e.g. GRP001" />
                </div>
                <div className="col-span-2">
                  <label className="label">Address</label>
                  <input className="input-field" value={editCustForm.address} onChange={e => setEditCustForm(f => ({...f, address: e.target.value}))} placeholder="Full address" />
                </div>
                <div className="col-span-2">
                  <label className="label">Notes</label>
                  <textarea className="input-field" rows={2} value={editCustForm.notes} onChange={e => setEditCustForm(f => ({...f, notes: e.target.value}))} placeholder="Any notes…" />
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setEditingCustomer(false)}
                  className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={editCustSaving}
                  className="flex-1 bg-[#1a2d70] text-white py-2.5 rounded-xl font-semibold hover:bg-[#3b9bd5] transition-colors disabled:opacity-50">
                  {editCustSaving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Policy Confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="text-5xl mb-4">⚠️</div>
            <h3 className="font-heading font-bold text-lg mb-2">Delete Policy?</h3>
            <p className="text-gray-500 text-sm mb-6">All documents attached to this policy will also be deleted. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={handleDeletePolicy}
                className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-xl font-semibold hover:bg-red-700">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
