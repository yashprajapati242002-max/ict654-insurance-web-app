import { useState } from 'react';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { Badge, ErrorBanner } from './ui';

const CHANNELS = { phone: 'Phone calls', sms: 'SMS', email: 'Email' };

/** Marketing consent for one customer (Spam Act 2003): record, withdraw, one-step unsubscribe. */
export default function ConsentPanel({ customerId }) {
  const { data, reload } = useApi(`/consents/customer/${customerId}`);
  const [source, setSource] = useState('Verbal, phone call');
  const [error, setError] = useState(null);

  async function record(channel, status) {
    setError(null);
    try {
      await api('/consents', { method: 'POST', body: { customer: customerId, channel, status, source } });
      reload();
    } catch (err) {
      setError(err);
    }
  }

  async function unsubscribe() {
    setError(null);
    try {
      await api('/consents/unsubscribe', { method: 'POST', body: { customer: customerId, source: 'Customer asked to unsubscribe' } });
      reload();
    } catch (err) {
      setError(err);
    }
  }

  const current = data?.current || {};
  return (
    <section className="card p-5" aria-labelledby="consent-h">
      <h2 id="consent-h" className="mb-1 font-semibold">Marketing consent</h2>
      <p className="mb-3 text-xs text-slate-500">Needed before offering new products. Renewal calls about existing cover are fine without it.</p>
      <ErrorBanner error={error} />
      <ul className="space-y-2 text-sm">
        {Object.entries(CHANNELS).map(([k, label]) => (
          <li key={k} className="flex flex-wrap items-center justify-between gap-2">
            <span>{label} {current[k] === 'granted' ? <Badge colour="green">Agreed</Badge> : current[k] === 'withdrawn' ? <Badge colour="red">Withdrawn</Badge> : <Badge>Not asked</Badge>}</span>
            <span className="flex gap-1">
              <button type="button" className="btn-secondary px-2 py-1 text-xs" onClick={() => record(k, 'granted')}>Agreed</button>
              <button type="button" className="btn-secondary px-2 py-1 text-xs" onClick={() => record(k, 'withdrawn')}>Withdraw</button>
            </span>
          </li>
        ))}
      </ul>
      <label className="mt-3 block text-xs text-slate-600" htmlFor="consent-source">How was this given?</label>
      <input id="consent-source" className="input mt-1" value={source} onChange={(e) => setSource(e.target.value)} />
      <button type="button" className="btn-danger mt-3 w-full" onClick={unsubscribe}>Unsubscribe from all marketing</button>
      {data?.history?.length > 0 && (
        <details className="mt-3 text-xs text-slate-600">
          <summary className="cursor-pointer">History ({data.history.length})</summary>
          <ul className="mt-1 space-y-1">{data.history.map((h) => <li key={h._id}>{formatDateTime(h.at)} · {h.channel} {h.status} · {h.source} · {h.recordedByName}</li>)}</ul>
        </details>
      )}
    </section>
  );
}
