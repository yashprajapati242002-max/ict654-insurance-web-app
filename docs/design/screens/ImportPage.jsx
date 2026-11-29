import React from 'react';

/* Design prototype for Gantt 2.4 (capstone screen W8). Uses fake demo data only. */

const STATS = [
  { label: 'Rows Read',      value: '3,412', sub: '804 repeated on department sheets', color: 'text-brand-800' },
  { label: 'Policies',       value: '2,608', sub: '2,191 customers · 987 groups',      color: 'text-blue-600' },
  { label: 'Insurer Names',  value: '2,602', sub: '37 fixed misspellings · 6 unknown', color: 'text-green-600' },
  { label: 'Phone Numbers',  value: '2,589', sub: '19 invalid · 214 reformatted to +61', color: 'text-amber-600' },
];

const SHEETS = [
  ['Sheet1', 'master', 2608], ['MOTOR', 'department', 412], ['HEALTH', 'department', 236],
  ['PA', 'department', 98], ['SME', 'department', 58],
];

const UNKNOWN = [
  ['INSURER XYZ LTD', 4, 'Insurer'],
  ['ZENITH COVER PTY', 2, 'Insurer'],
  ['HOSPTAL EXTRA', 2, 'Product'],
];

const ERRORS = [
  ['warning', 'Sheet1', 214, 'PREMIUM', 'Premium is text (“TBA”), kept as a note'],
  ['warning', 'MOTOR',   88, 'PHONE',   '8 digits, could not make a valid +61 number'],
  ['warning', 'Sheet1', 731, 'END DATE','End date is before start date'],
  ['info',    'HEALTH',  12, 'REMARKS', 'DOUBLE ENTRY, merged with Sheet1 row 40'],
  ['info',    'SME',     31, 'INSURER', '“Medibnk” matched to Medibank'],
];

export default function ImportPage() {
  return (
    <div className="space-y-5 page-enter">
      <div>
        <h1 className="font-heading font-bold text-2xl text-brand-800">Import Excel</h1>
        <p className="text-gray-500 text-sm">Upload the register. Nothing is saved until you confirm the preview.</p>
      </div>

      {/* Upload */}
      <div className="card flex items-center gap-4 flex-wrap">
        <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center text-2xl">📗</div>
        <div className="mr-auto">
          <div className="font-semibold text-gray-800">ALL_DEPT_FAKE_AU.xlsx</div>
          <div className="text-xs text-gray-500">1.2 MB · read in memory, the file is never stored</div>
        </div>
        <button className="btn-outline text-sm px-4 py-2">Choose another file</button>
        <button className="btn-primary text-sm px-5 py-2">✓ Confirm Import</button>
      </div>

      {/* Preview summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATS.map(s => (
          <div key={s.label} className="card">
            <div className={`text-3xl font-heading font-bold stat-number ${s.color}`}>{s.value}</div>
            <div className="text-sm font-medium text-gray-800 mt-1">{s.label}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card">
          <h2 className="font-heading font-semibold text-brand-800 mb-1">Sheets Found</h2>
          <p className="text-xs text-gray-500 mb-3">Columns are found by heading, not position.</p>
          <div className="space-y-2">
            {SHEETS.map(([n, kind, rows]) => (
              <div key={n} className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-2.5">
                <span className="font-semibold text-sm text-brand-800 w-20">{n}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${kind === 'master' ? 'bg-brand-50 text-brand-700' : 'bg-gray-200 text-gray-600'}`}>{kind}</span>
                <span className="ml-auto text-sm text-gray-600">{rows.toLocaleString('en-AU')} rows</span>
                <span className="text-green-600">✓</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="font-heading font-semibold text-brand-800 mb-1">Names We Could Not Match</h2>
          <p className="text-xs text-gray-500 mb-3">Map once; the alias is reused on every later import.</p>
          <div className="space-y-2">
            {UNKNOWN.map(([name, n, kind]) => (
              <div key={name} className="flex items-center gap-3 border border-gray-100 rounded-xl px-4 py-2.5">
                <span className="font-mono text-sm text-gray-800">“{name}”</span>
                <span className="text-xs text-gray-500">× {n}</span>
                <select aria-label={`Map ${name}`} className="input-field !w-auto !py-1 text-sm ml-auto"><option>Add as {kind.toLowerCase()} alias…</option></select>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-heading font-semibold text-brand-800">Error Report</h2>
            <p className="text-gray-500 text-sm">41 problems · re-importing the same file updates instead of duplicating</p>
          </div>
          <button className="btn-outline text-sm px-4 py-2">📥 Download CSV</button>
        </div>
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Level', 'Sheet', 'Row', 'Column', 'Problem'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {ERRORS.map(([lvl, sheet, row, col, msg]) => (
              <tr key={sheet + row}>
                <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-1 rounded-full ${lvl === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-sky-50 text-sky-700'}`}>{lvl}</span></td>
                <td className="px-4 py-3 text-sm font-medium">{sheet}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{row}</td>
                <td className="px-4 py-3 text-sm font-mono text-gray-600">{col}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{msg}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
