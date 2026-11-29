import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { exportToExcel } from '../../utils/helpers';

const SEGMENTS = [
  { key: 'healthNoMotor', icon: '🏥➡️🚗', title: 'Have Health, No Motor', desc: 'Great opportunity to sell motor insurance', color: 'text-blue-600', bg: 'bg-blue-50' },
  { key: 'motorNoHealth', icon: '🚗➡️🏥', title: 'Have Motor, No Health', desc: 'Ideal for cross-selling health insurance', color: 'text-red-600', bg: 'bg-red-50' },
  { key: 'noLifeTerm', icon: '📋', title: 'No Life or Income Cover', desc: 'Customers without life protection', color: 'text-purple-600', bg: 'bg-purple-50' },
  { key: 'singlePolicy', icon: '📊', title: 'Single Policy Only', desc: 'Upsell opportunity — only 1 policy', color: 'text-amber-600', bg: 'bg-amber-50' },
];

export default function CrossSellPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSegment, setActiveSegment] = useState('healthNoMotor');

  useEffect(() => {
    api.get('/customers/cross-sell')
      .then(res => setData(res.data.data))
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = (segmentKey) => {
    const seg = SEGMENTS.find(s => s.key === segmentKey);
    const customers = data?.[segmentKey] || [];
    const exportData = customers.map(c => ({ Name: c.name, Phone: c.phone, Email: c.email || '', Address: c.address || '' }));
    exportToExcel(exportData, `policynest-crosssell-${segmentKey}`);
    toast.success(`Exported ${customers.length} records`);
  };

  const active = SEGMENTS.find(s => s.key === activeSegment);
  const customers = data?.[activeSegment] || [];

  return (
    <div className="space-y-5 page-enter">
      <div>
        <h1 className="font-heading font-bold text-2xl text-brand-800">Cross-Sell Intelligence</h1>
        <p className="text-gray-500 text-sm">Smart leads to upsell and cross-sell policies</p>
        <p className="mt-2 text-xs bg-sky-50 border border-sky-100 text-sky-900 rounded-lg px-3 py-2">Offering a new product is marketing: open the customer and check their consent first (Spam Act 2003). The Leads page shows consent for each person.</p>
      </div>

      {/* Segment Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {SEGMENTS.map(seg => (
          <button key={seg.key} onClick={() => setActiveSegment(seg.key)}
            className={`card text-left cursor-pointer transition-all hover:shadow-lg ${activeSegment === seg.key ? 'ring-2 ring-brand-700' : ''}`}>
            <div className={`text-2xl mb-2 w-10 h-10 ${seg.bg} rounded-xl flex items-center justify-center`}>{seg.icon}</div>
            <div className={`text-2xl font-heading font-bold ${seg.color}`}>{loading ? '...' : (data?.[seg.key]?.length || 0)}</div>
            <div className="text-sm font-medium text-gray-800 mt-1">{seg.title}</div>
            <div className="text-xs text-gray-400 mt-0.5">{seg.desc}</div>
          </button>
        ))}
      </div>

      {/* Leads Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-heading font-semibold text-brand-800">{active?.title}</h2>
            <p className="text-gray-500 text-sm">{customers.length} customers</p>
          </div>
          <button onClick={() => handleExport(activeSegment)} className="btn-outline text-sm px-4 py-2 flex items-center gap-2">
            📥 Export Excel
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-brand-700 border-t-transparent rounded-full animate-spin"></div></div>
        ) : customers.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <div className="text-3xl mb-2">🎉</div>
            <p>No customers in this segment</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Name', 'Phone', 'Email', 'Address', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {customers.map(c => (
                  <tr key={c._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-brand-700 rounded-full flex items-center justify-center text-white font-bold text-xs">{c.name[0]}</div>
                        <span className="font-medium text-sm">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{c.phone}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{c.email || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{c.address || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <a href={`/admin/customers/${c._id}`} className="text-xs bg-brand-50 text-brand-700 px-2 py-1 rounded font-medium">View</a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
