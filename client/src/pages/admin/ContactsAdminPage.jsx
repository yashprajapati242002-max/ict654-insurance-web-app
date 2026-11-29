import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { formatDate, toInternational } from '../../utils/helpers';

const STATUS_COLORS = { new: 'bg-blue-100 text-blue-700', contacted: 'bg-yellow-100 text-yellow-700', closed: 'bg-green-100 text-green-700' };

export default function ContactsAdminPage() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/contact', { params: { status: filterStatus || undefined } });
      setContacts(res.data.data);
    } catch {
      toast.error('Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchContacts(); }, [filterStatus]);

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.put(`/contact/${id}`, { status });
      toast.success('Status updated');
      fetchContacts();
    } catch {
      toast.error('Failed to update');
    }
  };

  return (
    <div className="space-y-5 page-enter">
      <div>
        <h1 className="font-heading font-bold text-2xl text-brand-800">Website Enquiries</h1>
        <p className="text-gray-500 text-sm">Contact form submissions from the website</p>
      </div>

      <div className="card p-4 flex gap-2 flex-wrap">
        {['', 'new', 'contacted', 'closed'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filterStatus === s ? 'bg-brand-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
          </button>
        ))}
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-brand-700 border-t-transparent rounded-full animate-spin"></div></div>
        ) : contacts.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-3">📬</div>
            <p>No enquiries found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {contacts.map(c => (
              <div key={c._id} className="p-4 hover:bg-gray-50">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-gray-800">{c.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[c.status]}`}>{c.status}</span>
                      {c.policyType && <span className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full">{c.policyType}</span>}
                    </div>
                    <div className="text-xs text-gray-500 space-x-3 mb-2">
                      <span>📞 {c.phone}</span>
                      {c.email && <span>📧 {c.email}</span>}
                      <span>🕐 {formatDate(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{c.message}</p>
                    <p className={`text-[11px] font-semibold mt-1 ${c.marketingConsent ? 'text-green-700' : 'text-gray-400'}`}>{c.marketingConsent ? '✓ Agreed to hear about offers' : 'No marketing consent: reply to this enquiry only'}</p>
                  </div>
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <a href={`tel:${c.phone}`} className="text-xs bg-brand-50 text-brand-700 px-3 py-1.5 rounded-lg font-medium text-center">📞 Call</a>
                    {c.email && <a href={`mailto:${c.email}`} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-medium text-center">📧 Email</a>}
                    <a href={`https://wa.me/${toInternational(c.phone)}`} target="_blank" rel="noopener noreferrer" className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-lg font-medium text-center">💬 WA</a>
                    {c.status === 'new' && <button onClick={() => handleUpdateStatus(c._id, 'contacted')} className="text-xs bg-yellow-50 text-yellow-700 px-3 py-1.5 rounded-lg font-medium">Contacted</button>}
                    {c.status !== 'closed' && <button onClick={() => handleUpdateStatus(c._id, 'closed')} className="text-xs bg-gray-50 text-gray-600 px-3 py-1.5 rounded-lg font-medium">Close</button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
