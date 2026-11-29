import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import api from '../../utils/api';
import { formatCurrency, formatDate, getDaysLeft, POLICY_TYPE_LABELS } from '../../utils/helpers';

const ESC_TYPE_LABELS = {
  not_convinced:'Not Convinced', follow_up:'Follow-Up', renewal_done:'Renewal Done', callback:'Callback', other:'Other',
};
const ESC_TYPE_COLORS = {
  not_convinced:'bg-red-100 text-red-700', follow_up:'bg-orange-100 text-orange-700',
  renewal_done:'bg-emerald-100 text-emerald-700', callback:'bg-blue-100 text-blue-700', other:'bg-gray-100 text-gray-600',
};

const PIE_COLORS = ['#1a2d70','#3b9bd5','#22c55e','#f97316','#8b5cf6','#ef4444','#06b6d4','#84cc16'];

const StatCard = ({ icon, label, value, sub, color = 'text-[#1a2d70]', to }) => {
  const content = (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all group">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{label}</p>
          <p className={`font-heading font-bold text-3xl mt-1 ${color}`}>{value}</p>
          {sub && <p className="text-gray-400 text-xs mt-1">{sub}</p>}
        </div>
        <div className="text-3xl group-hover:scale-110 transition-transform">{icon}</div>
      </div>
    </div>
  );
  return to ? <Link to={to}>{content}</Link> : content;
};

export default function DashboardHome() {
  const [stats, setStats]         = useState(null);
  const [loading, setLoading]     = useState(true);
  const [escalations, setEsc]     = useState([]);
  const [teamLogs, setTeamLogs]   = useState([]);
  const [resolving, setResolving] = useState(null);
  const [resolveNote, setResolveNote] = useState('');

  useEffect(() => {
    api.get('/dashboard/stats').then(res => setStats(res.data.data)).catch(() => {}).finally(() => setLoading(false));
    api.get('/escalations', { params: { limit: 10 } }).then(r => setEsc(r.data.data || [])).catch(() => {});
    api.get('/daily-logs/team').then(r => setTeamLogs(r.data.data || [])).catch(() => {});
  }, []);

  const resolveEscalation = async (id) => {
    try {
      await api.put(`/escalations/${id}`, { status: 'resolved', resolvedNote });
      setEsc(prev => prev.map(e => e._id === id ? { ...e, status: 'resolved', resolvedNote } : e));
      setResolving(null); setResolveNote('');
    } catch { alert('Failed'); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 border-4 border-[#1a2d70] border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  const pieData = (stats?.policiesByType || []).map(d => ({
    name: POLICY_TYPE_LABELS[d._id] || d._id,
    value: d.count,
  }));

  const companyBarData = (stats?.policiesByCompany || []).slice(0, 8).map(d => ({
    name: d._id,
    count: d.count,
    premium: Math.round((d.premium || 0) / 1000),
  }));

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="font-heading font-bold text-2xl text-[#1a2d70]">Dashboard Overview</h1>
        <p className="text-gray-500 text-sm">Welcome back! Here's your portfolio at a glance.</p>
      </div>

      {/* Primary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🏠" label="Family Groups" value={(stats?.totalGroups || 0).toLocaleString()} sub="unique group codes" to="/admin/groups" />
        <StatCard icon="👥" label="Customers" value={(stats?.totalCustomers || 0).toLocaleString()} to="/admin/customers" />
        <StatCard icon="📋" label="Active Policies" value={(stats?.activePolicies || 0).toLocaleString()} sub={`${stats?.expiredPolicies || 0} expired`} color="text-emerald-600" />
        <StatCard icon="💼" label="Active Portfolio" value={formatCurrency(stats?.totalPremium || 0)} sub="active policies only" color="text-[#1a2d70]" />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🔔" label="Renewals Due (30d)" value={stats?.renewalsDueThisMonth || 0} color="text-orange-500" to="/admin/renewals" />
        <StatCard icon="💰" label="Collected (MTD)" value={formatCurrency(stats?.premiumCollectedThisMonth || 0)} color="text-emerald-600" to="/admin/collections" />
        <StatCard icon="📊" label="Total Policies" value={(stats?.totalPolicies || 0).toLocaleString()} />
        <StatCard icon="🏥" label="Open Claims" value={(stats?.claimsByStatus?.find(c => c._id === 'open')?.count || 0)} color="text-red-500" to="/admin/claims" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dept Pie */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-heading font-semibold text-[#1a2d70] mb-4">Active Portfolio by Department</h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={3} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val) => [`${val} policies`, '']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400">No policy data yet</div>
          )}
        </div>

        {/* Company Bar */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-heading font-semibold text-[#1a2d70] mb-4">Top Companies — Active Policies</h2>
          {companyBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={companyBarData} margin={{ top: 0, right: 0, left: -20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b9bd5" radius={[4,4,0,0]} name="Policies" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400">No data yet</div>
          )}
        </div>
      </div>

      {/* Upcoming Renewals + Claims side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-semibold text-[#1a2d70]">Upcoming Renewals</h2>
            <Link to="/admin/renewals" className="text-[#3b9bd5] text-sm font-medium hover:underline">View All →</Link>
          </div>
          <div className="space-y-2">
            {stats?.upcomingRenewals?.length > 0 ? stats.upcomingRenewals.map(policy => {
              const days = getDaysLeft(policy.endDate);
              return (
                <div key={policy._id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-[#1a2d70]/5 transition-all">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-gray-800 truncate">{policy.customerId?.name}</div>
                    <div className="text-xs text-gray-400">{POLICY_TYPE_LABELS[policy.type]} · {policy.company}</div>
                  </div>
                  <div className={`text-xs font-bold px-2.5 py-1 rounded-full ml-2 flex-shrink-0 ${days <= 7 ? 'bg-red-100 text-red-700' : days <= 15 ? 'bg-orange-100 text-orange-700' : 'bg-[#3b9bd5]/15 text-[#1a2d70]'}`}>
                    {days}d
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-8 text-gray-400 text-sm">No renewals due in 30 days</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-semibold text-[#1a2d70]">Claims & Quick Actions</h2>
          </div>
          {stats?.claimsByStatus?.length > 0 && (
            <div className="flex gap-3 flex-wrap mb-5">
              {stats.claimsByStatus.map(c => (
                <div key={c._id} className="bg-gray-50 rounded-xl px-4 py-3 text-center flex-1 min-w-[80px]">
                  <div className="text-xl font-black text-[#1a2d70]">{c.count}</div>
                  <div className="text-xs text-gray-500 capitalize mt-0.5">{c._id?.replace('_', ' ')}</div>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Family Groups', to: '/admin/groups', icon: '🏠' },
              { label: 'Departments', to: '/admin/departments', icon: '🗂️' },
              { label: 'View Renewals', to: '/admin/renewals', icon: '🔁' },
              { label: 'Log Claim', to: '/admin/claims', icon: '🏥' },
            ].map(a => (
              <Link key={a.to} to={a.to}
                className="flex items-center gap-2 p-3 rounded-xl bg-[#1a2d70]/5 hover:bg-[#1a2d70]/10 transition-all group">
                <span className="text-xl group-hover:scale-110 transition-transform">{a.icon}</span>
                <span className="text-sm font-medium text-[#1a2d70]">{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
      {/* Staff Escalations + Team Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Escalations */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-semibold text-[#1a2d70]">Staff Escalations</h2>
            <Link to="/admin/renewal-desk" className="text-[#3b9bd5] text-sm font-medium hover:underline">View All →</Link>
          </div>
          {escalations.filter(e => e.status === 'pending').length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-sm">No pending escalations</div>
          ) : (
            <div className="space-y-2">
              {escalations.filter(e => e.status === 'pending').slice(0, 5).map(esc => (
                <div key={esc._id} className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${ESC_TYPE_COLORS[esc.type]}`}>
                          {ESC_TYPE_LABELS[esc.type]}
                        </span>
                        <span className="font-semibold text-sm text-gray-800">{esc.customerName || '—'}</span>
                        {esc.customerPhone && <span className="text-xs text-gray-400">{esc.customerPhone}</span>}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        From: {esc.fromUserName} · {new Date(esc.createdAt).toLocaleDateString('en-AU', { day:'2-digit', month:'short' })}
                      </div>
                      {esc.note && <div className="text-xs text-gray-400 mt-1 italic truncate">{esc.note}</div>}
                    </div>
                    <button onClick={() => setResolving(esc._id)}
                      className="text-xs bg-emerald-600 text-white px-2.5 py-1 rounded-lg hover:bg-emerald-700 font-semibold flex-shrink-0">
                      Resolve
                    </button>
                  </div>
                  {resolving === esc._id && (
                    <div className="mt-2 flex gap-2">
                      <input value={resolveNote} onChange={e => setResolveNote(e.target.value)}
                        placeholder="Resolution note (optional)" autoFocus
                        className="flex-1 text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#3b9bd5]" />
                      <button onClick={() => resolveEscalation(esc._id)}
                        className="text-xs bg-[#1a2d70] text-white px-3 py-1.5 rounded-lg font-semibold">Done</button>
                      <button onClick={() => { setResolving(null); setResolveNote(''); }}
                        className="text-xs text-gray-400 px-2 py-1.5">✕</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Team Activity Today */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-heading font-semibold text-[#1a2d70] mb-4">Team Activity Today</h2>
          {teamLogs.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-sm">No activity logged today</div>
          ) : (
            <div className="space-y-3">
              {teamLogs.map(log => (
                <div key={log._id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                  <div className="w-8 h-8 bg-[#1a2d70]/10 rounded-full flex items-center justify-center text-[#1a2d70] text-xs font-black flex-shrink-0">
                    {log.userId?.name?.[0] || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-gray-800">{log.userId?.name || '—'}</div>
                    <div className="text-xs text-gray-400">
                      {log.callsAttended} call{log.callsAttended !== 1 ? 's' : ''} · {log.activities?.length || 0} activities
                    </div>
                  </div>
                  <div className="text-2xl font-black text-[#1a2d70]">{log.callsAttended}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
