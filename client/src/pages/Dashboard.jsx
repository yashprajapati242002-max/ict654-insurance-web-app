import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi } from '../lib/useApi';
import { useAuth } from '../auth/AuthContext';
import { formatAUD, formatMonth, LINE_LABELS } from '../lib/format';
import { ErrorBanner, Loading, PageHeader, StatCard } from '../components/ui';
import { STATUS_LABELS } from '../components/RenewalActions';

// Colour-blind safe palette (Okabe-Ito)
const COLOURS = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9', '#D55E00', '#F0E442', '#000000'];
const FUNNEL_COLOURS = { upcoming: '#94a3b8', contacted: '#0072B2', quoted: '#CC79A7', renewed: '#009E73', lapsed: '#D55E00' };

function nextMonths(n = 12) {
  const out = [];
  const d = new Date();
  for (let i = 0; i < n; i += 1) {
    const m = new Date(Date.UTC(d.getFullYear(), d.getMonth() + i, 1));
    out.push(m.toISOString().slice(0, 7));
  }
  return out;
}

const audShort = (v) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`);

export default function Dashboard() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ month: '', insurer: '', staff: '' });
  const { data, error, loading } = useApi('/dashboard', filters);
  const insurers = useApi('/insurers');
  const team = useApi('/users');
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <div>
      <PageHeader title={`G'day, ${user?.name?.split(' ')[0] || ''}`} subtitle="Renewals, premium and workload across the team." />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Renewal month
          <select className="input mt-1" value={filters.month} onChange={set('month')}>
            <option value="">Next 12 months</option>
            {nextMonths().map((m) => <option key={m} value={m}>{formatMonth(`${m}-01T00:00:00Z`)}</option>)}
          </select>
        </label>
        <label className="text-sm">Insurer
          <select className="input mt-1" value={filters.insurer} onChange={set('insurer')}>
            <option value="">All insurers</option>
            {(insurers.data?.insurers || []).map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Staff member
          <select className="input mt-1" value={filters.staff} onChange={set('staff')}>
            <option value="">Everyone</option>
            {(team.data?.users || []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
      </div>
      <ErrorBanner error={error} />
      {loading && !data ? <Loading /> : data && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Open renewals" value={data.kpis.openRenewals.toLocaleString('en-AU')} hint={`${data.kpis.unassigned} with no owner`} />
            <StatCard label="Due in the next 30 days" value={data.kpis.dueIn30.toLocaleString('en-AU')} hint={`${data.kpis.overdue} overdue from earlier months`} />
            <StatCard label="Premium due in 90 days" value={formatAUD(data.kpis.premiumDue90)} />
            <StatCard label="Open leads" value={data.kpis.openLeads.toLocaleString('en-AU')} hint={`${data.kpis.leadsWon} won so far`} />
          </div>

          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            <section className="card p-5" aria-labelledby="funnel-h">
              <h2 id="funnel-h" className="mb-3 font-semibold">Renewal funnel</h2>
              <div className="h-64">
                <ResponsiveContainer>
                  <BarChart data={data.funnel.map((f) => ({ ...f, label: STATUS_LABELS[f.status] }))} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="label" width={80} />
                    <Tooltip formatter={(v, n, p) => [`${v} renewals · ${formatAUD(p.payload.premium)}`, 'Count']} />
                    <Bar dataKey="count" name="Renewals">
                      {data.funnel.map((f) => <Cell key={f.status} fill={FUNNEL_COLOURS[f.status]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="sr-only">{data.funnel.map((f) => `${STATUS_LABELS[f.status]}: ${f.count}`).join(', ')}</p>
            </section>

            <section className="card p-5" aria-labelledby="month-h">
              <h2 id="month-h" className="mb-3 font-semibold">Renewals by month</h2>
              <div className="h-64">
                <ResponsiveContainer>
                  <BarChart data={data.renewalsByMonth.map((m) => ({ ...m, label: formatMonth(`${m.month}-01T00:00:00Z`) }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis allowDecimals={false} />
                    <Tooltip formatter={(v, n, p) => (n === 'Renewals' ? [`${v} (${formatAUD(p.payload.premium)})`, n] : [v, n])} />
                    <Legend />
                    <Bar dataKey="count" name="Renewals" fill="#0072B2" />
                    <Bar dataKey="renewed" name="Renewed" fill="#009E73" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card p-5" aria-labelledby="ins-h">
              <h2 id="ins-h" className="mb-3 font-semibold">Annual premium by insurer</h2>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.premiumByInsurer} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={audShort} />
                    <YAxis type="category" dataKey="insurer" width={120} fontSize={12} />
                    <Tooltip formatter={(v, n, p) => [`${formatAUD(v)} · ${p.payload.policies} policies`, 'Premium']} />
                    <Bar dataKey="premium" fill="#0f766e" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card p-5" aria-labelledby="line-h">
              <h2 id="line-h" className="mb-3 font-semibold">Annual premium by product line</h2>
              <div className="h-72">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={data.premiumByLine.map((l) => ({ ...l, name: LINE_LABELS[l.line] || 'Unknown' }))} dataKey="premium" nameKey="name" outerRadius={95} label={(e) => e.name}>
                      {data.premiumByLine.map((l, i) => <Cell key={l.line} fill={COLOURS[i % COLOURS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n, p) => [`${formatAUD(v)} · ${p.payload.policies} policies`, n]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <section className="card overflow-x-auto" aria-labelledby="work-h">
            <h2 id="work-h" className="px-5 pt-4 font-semibold">Staff workload</h2>
            <table className="table mt-2">
              <thead><tr><th scope="col">Staff member</th><th scope="col">Open renewals</th><th scope="col">Due in 30 days</th><th scope="col">Open leads</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.workload.map((w) => (
                  <tr key={`${w.staffId}-${w.staff}`}>
                    <td>{w.staffId ? <Link className="text-brand-700 hover:underline" to={`/renewals?assignedTo=${w.staffId}`}>{w.staff}</Link> : w.staff}</td>
                    <td>{w.openRenewals}</td><td>{w.dueIn30}</td><td>{w.openLeads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
