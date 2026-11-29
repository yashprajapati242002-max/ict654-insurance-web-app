import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const CHANNELS = { phone: 'Phone calls', sms: 'SMS', email: 'Email' };
const fmt = (d) => new Date(d).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'medium', timeStyle: 'short' });

/** Marketing consent for one customer (Spam Act 2003): record, withdraw, one-step unsubscribe. */
export default function ConsentPanel({ customerId }) {
  const [data, setData] = useState({ current: {}, history: [] });
  const [source, setSource] = useState('Verbal, phone call');

  const load = useCallback(() => {
    api.get(`/consents/customer/${customerId}`).then((r) => setData(r.data)).catch(() => {});
  }, [customerId]);
  useEffect(() => { load(); }, [load]);

  const record = async (channel, status) => {
    try { await api.post('/consents', { customer: customerId, channel, status, source }); load(); } catch (err) { toast.error(err.response?.data?.message || 'Could not save'); }
  };
  const unsubscribe = async () => {
    try { await api.post('/consents/unsubscribe', { customer: customerId, source: 'Customer asked to unsubscribe' }); toast.success('Unsubscribed from all marketing'); load(); } catch (err) { toast.error(err.response?.data?.message || 'Could not save'); }
  };

  const badge = (v) => (v === 'granted' ? <span className="text-xs font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Agreed</span>
    : v === 'withdrawn' ? <span className="text-xs font-semibold bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Withdrawn</span>
      : <span className="text-xs font-semibold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Not asked</span>);

  return (
    <section className="card" aria-labelledby="consent-h">
      <h2 id="consent-h" className="font-heading font-bold text-[#1a2d70]">✅ Marketing consent</h2>
      <p className="text-xs text-gray-500 mt-1 mb-3">Needed before offering new products. Renewal calls about cover they already hold are fine without it.</p>
      <ul className="space-y-2 text-sm">
        {Object.entries(CHANNELS).map(([k, label]) => (
          <li key={k} className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">{label} {badge(data.current[k])}</span>
            <span className="flex gap-1">
              <button onClick={() => record(k, 'granted')} className="text-xs border border-gray-200 px-2 py-1 rounded-lg hover:bg-gray-50">Agreed</button>
              <button onClick={() => record(k, 'withdrawn')} className="text-xs border border-gray-200 px-2 py-1 rounded-lg hover:bg-gray-50">Withdraw</button>
            </span>
          </li>
        ))}
      </ul>
      <label className="block text-xs text-gray-500 mt-3" htmlFor="consent-source">How was this given?</label>
      <input id="consent-source" className="input-field py-2 mt-1 text-sm" value={source} onChange={(e) => setSource(e.target.value)} />
      <button onClick={unsubscribe} className="mt-3 w-full text-sm font-semibold text-red-600 border border-red-200 rounded-xl py-2 hover:bg-red-50">Unsubscribe from all marketing</button>
      {data.history.length > 0 && (
        <details className="mt-3 text-xs text-gray-500">
          <summary className="cursor-pointer">History ({data.history.length})</summary>
          <ul className="mt-1 space-y-1">{data.history.map((h) => <li key={h._id}>{fmt(h.at)} · {h.channel} {h.status} · {h.source} · {h.recordedByName}</li>)}</ul>
        </details>
      )}
    </section>
  );
}
