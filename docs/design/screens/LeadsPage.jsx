import React, { useState } from 'react';

/* Design prototype for Gantt 2.4 (capstone screen W7). Uses fake demo data only. */

const SOURCES = [
  { key: 'healthNoMotor', icon: '🚗', title: 'Has Health, No Motor', count: 1234, color: 'text-blue-600',   bg: 'bg-blue-50' },
  { key: 'motorNoHealth', icon: '🏥', title: 'Has Motor, No Health', count: 434,  color: 'text-red-600',    bg: 'bg-red-50' },
  { key: 'noLife',        icon: '📋', title: 'No Life / Term',       count: 2190, color: 'text-purple-600', bg: 'bg-purple-50' },
  { key: 'single',        icon: '📊', title: 'Single Policy Only',   count: 1878, color: 'text-amber-600',  bg: 'bg-amber-50' },
  { key: 'noOwner',       icon: '🔁', title: 'Renewal, No Owner',    count: 38,   color: 'text-sky-600',    bg: 'bg-sky-50',   isNew: true },
  { key: 'web',           icon: '📬', title: 'Website Enquiries',    count: 12,   color: 'text-emerald-600',bg: 'bg-emerald-50', isNew: true },
];

const LEADS = [
  { score: 82, name: 'MEI RACHEL YIP',        phone: '0355501310', why: 'Renewal in 9 days, no owner',  consent: 'Phone', ok: true,  owner: '',        status: 'New' },
  { score: 72, name: 'KASUN JASON THAPA',     phone: '0870101896', why: 'Has motor, no health',          consent: 'None',  ok: false, owner: 'Mia Chen', status: 'Working' },
  { score: 66, name: 'FATIMA LINDA ABOUD',    phone: '0755508725', why: 'Website enquiry: life cover',   consent: 'Email', ok: true,  owner: '',        status: 'New' },
  { score: 61, name: 'MEERA GRACE BHATTARAI', phone: '0770101921', why: 'Has health, no motor',          consent: 'SMS',   ok: true,  owner: 'Mia Chen', status: 'Quote sent' },
  { score: 58, name: 'AHMAD OLIVER ABOUD',    phone: '0755508725', why: 'Single policy only',            consent: 'Withdrawn', ok: false, owner: 'Sam Taylor', status: 'Do not contact' },
  { score: 54, name: 'NATHAN LIAM FLETCHER',  phone: '0870102385', why: 'No life / term in family',      consent: 'Phone', ok: true,  owner: '',        status: 'New' },
];

const FACTORS = [
  ['+20', 'Family has a gap in its cover (no health)'],
  ['+15', 'Family holds 5 policies'],
  ['+15', 'Family premiums over $5,000 a year'],
  ['+12', 'Next renewal in 25 days'],
  ['+10', 'Valid +61 phone number'],
  ['+0',  'No marketing consent yet'],
];

const scoreColor = s => s >= 75 ? 'bg-red-100 text-red-700' : s >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600';
const statusColor = {
  'New': 'bg-sky-50 text-sky-700', 'Working': 'bg-blue-50 text-blue-700',
  'Quote sent': 'bg-purple-50 text-purple-700', 'Do not contact': 'bg-gray-100 text-gray-700',
};

export default function LeadsPage() {
  const [active, setActive] = useState('motorNoHealth');
  const [sel, setSel] = useState(1);
  const lead = LEADS[sel];

  return (
    <div className="space-y-5 page-enter">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-800">Leads</h1>
          <p className="text-gray-500 text-sm">Opportunities found in our own data. PolicyNest never contacts anyone by itself.</p>
        </div>
        <button className="btn-primary text-sm px-4 py-2">🔍 Find New Leads</button>
      </div>

      {/* Lead sources */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {SOURCES.map(s => (
          <button key={s.key} onClick={() => setActive(s.key)}
            className={`card text-left transition-all hover:shadow-lg relative ${active === s.key ? 'ring-2 ring-brand-700' : ''}`}>
            {s.isNew && <span className="absolute top-3 right-3 text-[10px] font-bold uppercase bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded">New</span>}
            <div className={`text-xl mb-2 w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center`}>{s.icon}</div>
            <div className={`text-2xl font-heading font-bold ${s.color}`}>{s.count.toLocaleString('en-AU')}</div>
            <div className="text-xs font-medium text-gray-800 mt-1">{s.title}</div>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Lead list */}
        <div className="card lg:col-span-2">
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <h2 className="font-heading font-semibold text-brand-800 mr-auto">Open Leads <span className="text-gray-500 font-normal text-sm">· sorted by score</span></h2>
            {['Status: Open', 'Score: 50+', 'Owner: Anyone'].map(f => (
              <select key={f} aria-label={f} className="input-field !w-auto !py-1.5 text-sm"><option>{f}</option></select>
            ))}
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Score', 'Customer', 'Opportunity', 'Consent', 'Owner', 'Status'].map(h => (
                <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {LEADS.map((l, i) => (
                <tr key={l.name} onClick={() => setSel(i)}
                  className={`cursor-pointer ${sel === i ? 'bg-brand-50' : 'hover:bg-gray-50'}`}>
                  <td className="px-3 py-3"><span className={`inline-flex w-9 justify-center py-1 rounded-lg text-sm font-bold ${scoreColor(l.score)}`}>{l.score}</span></td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-brand-700 rounded-full flex items-center justify-center text-white font-bold text-xs">{l.name[0]}</div>
                      <div><div className="font-medium text-sm">{l.name}</div><div className="text-xs text-gray-600">{l.phone}</div></div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-sm text-gray-600">{l.why}</td>
                  <td className="px-3 py-3 text-sm">
                    <span className={l.ok ? 'text-green-700' : 'text-red-700'}>{l.ok ? '✓' : '✗'} {l.consent}</span>
                  </td>
                  <td className="px-3 py-3 text-sm text-gray-600">{l.owner || '—'}</td>
                  <td className="px-3 py-3"><span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusColor[l.status]}`}>{l.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Work panel */}
        <div className="space-y-4">
          <div className="card !p-0 overflow-hidden">
            <div className="bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] text-white px-5 py-4">
              <div className="text-xs uppercase tracking-wider opacity-80">Work lead</div>
              <div className="font-heading font-bold text-lg">{lead.name}</div>
              <div className="text-sm opacity-90">{lead.why} · score {lead.score}</div>
            </div>
            <div className="p-5 space-y-3">
              {!lead.ok && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl p-3">
                  ⚠️ No marketing consent on record. Record consent first, or choose “Do not contact”.
                </div>
              )}
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" className="w-4 h-4" /> Customer agreed to be contacted on this call
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="lead-owner">Owner</label><select id="lead-owner" className="input-field text-sm"><option>{lead.owner || 'Unassigned'}</option></select></div>
                <div><label className="label" htmlFor="lead-outcome">Call outcome</label><select id="lead-outcome" className="input-field text-sm"><option>Not called yet</option></select></div>
              </div>
              <div><label className="label" htmlFor="lead-note">Note</label><textarea id="lead-note" rows={2} className="input-field text-sm" placeholder="What did the customer say?" /></div>
              <div className="flex gap-2">
                <button className="btn-primary text-sm px-4 py-2 flex-1">Save</button>
                <button className="btn-outline text-sm px-4 py-2">📞 Call</button>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-heading font-semibold text-brand-800 mb-2">Why 72?</h3>
            <ul className="space-y-1.5">
              {FACTORS.map(([pts, txt]) => (
                <li key={txt} className="flex gap-3 text-sm"><span className="w-9 font-bold text-brand-700">{pts}</span><span className="text-gray-600">{txt}</span></li>
              ))}
            </ul>
            <p className="text-xs text-gray-500 mt-3 border-t border-gray-100 pt-2">Never used: age, gender, postcode, name or cultural background.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
