import React, { useEffect, useState } from 'react';

// value: "HH:MM" (24h), onChange: fires synthetic event with name + value in 24h
export default function TimePickerAMPM({ value, onChange, name, className }) {
  const parse = v => {
    const [hStr, mStr] = (v || '10:00').split(':');
    const h24 = parseInt(hStr) || 0;
    return {
      hour:   h24 % 12 || 12,
      minute: mStr || '00',
      ampm:   h24 >= 12 ? 'PM' : 'AM',
    };
  };

  const [state, setState] = useState(() => parse(value));

  // Sync if parent changes value externally
  useEffect(() => { setState(parse(value)); }, [value]);

  const emit = (next) => {
    let h24 = next.ampm === 'AM' ? next.hour % 12 : (next.hour % 12) + 12;
    const v24 = `${String(h24).padStart(2, '0')}:${next.minute}`;
    onChange({ target: { name, value: v24 } });
  };

  const set = (key, val) => {
    const next = { ...state, [key]: val };
    setState(next);
    emit(next);
  };

  const sel = className || 'text-sm border border-gray-200 rounded-lg px-2 py-2 focus:outline-none focus:ring-2 focus:ring-[#3b9bd5]/30 focus:border-[#3b9bd5] bg-white';

  return (
    <div className="flex items-center gap-1">
      <select value={state.hour} onChange={e => set('hour', Number(e.target.value))} className={sel + ' w-14 text-center'}>
        {[...Array(12)].map((_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
      </select>
      <span className="text-gray-400 font-bold text-sm">:</span>
      <select value={state.minute} onChange={e => set('minute', e.target.value)} className={sel + ' w-16 text-center'}>
        {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => (
          <option key={m} value={m}>{m}</option>
        ))}
      </select>
      <select value={state.ampm} onChange={e => set('ampm', e.target.value)} className={sel + ' w-16 text-center font-bold'}>
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
}
