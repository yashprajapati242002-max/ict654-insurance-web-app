import React, { useEffect, useRef, useState, useCallback } from 'react';
import api from '../../utils/api';

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1100, 880, 1100].forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      const t = ctx.currentTime + i * 0.3;
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  } catch { /* audio blocked by browser until user interacts */ }
}

function vibrate() {
  try { navigator.vibrate?.([300, 100, 300, 100, 500]); } catch {}
}

function toMins(timeStr) {
  const [h, m] = (timeStr || '').split(':').map(Number);
  return h * 60 + (m || 0);
}

/* ── Alert popup ────────────────────────────────────────────────────────── */
function ReminderAlert({ reminders, onDismiss }) {
  if (!reminders.length) return null;
  const r = reminders[0];
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-sm px-4">
      <div className="bg-amber-500 rounded-2xl shadow-2xl p-4 border-2 border-amber-300 animate-pulse-once">
        <div className="flex items-start gap-3">
          <span className="text-3xl">⏰</span>
          <div className="flex-1 min-w-0">
            <p className="font-black text-white text-base leading-tight">{r.title}</p>
            {r.customerName && (
              <p className="text-amber-100 text-sm mt-0.5">
                👤 {r.customerName}{r.customerPhone ? ` · ${r.customerPhone}` : ''}
              </p>
            )}
            {r.note && <p className="text-amber-100 text-xs mt-0.5 italic">{r.note}</p>}
            {reminders.length > 1 && (
              <p className="text-amber-200 text-xs mt-1">
                +{reminders.length - 1} more reminder{reminders.length > 2 ? 's' : ''}
              </p>
            )}
          </div>
          <button onClick={onDismiss}
            className="text-white/80 hover:text-white text-2xl leading-none flex-shrink-0 font-bold">
            ×
          </button>
        </div>
        {r.customerPhone && (
          <a href={`tel:${r.customerPhone}`}
            className="mt-3 block w-full text-center py-2 rounded-xl bg-white text-amber-600 font-black text-sm hover:bg-amber-50 transition-colors">
            📞 Call Now
          </a>
        )}
        <button onClick={onDismiss}
          className="mt-2 block w-full text-center py-1.5 rounded-xl bg-amber-600 text-white font-semibold text-xs hover:bg-amber-700 transition-colors">
          Dismiss
        </button>
      </div>
    </div>
  );
}

export default function ReminderNotifier() {
  const notifiedRef = useRef(new Set());
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const check = useCallback(async (isInit = false) => {
    try {
      const r   = await api.get('/reminders', { params: { done: 'false' } });
      const all = r.data.data || [];

      const now     = new Date();
      const pad     = n => String(n).padStart(2, '0');
      const today   = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
      const nowMins = now.getHours() * 60 + now.getMinutes();

      // On initial page load: silently mark old reminders so we don't fire stale ones.
      // "Old" = more than 10 minutes ago (so reminders missed in last 10 min still fire).
      if (isInit) {
        all.forEach(rem => {
          if (notifiedRef.current.has(rem._id)) return;
          if (!rem.dueDate || !rem.dueTime) return;
          if (rem.dueDate > today) return;
          if (rem.dueDate < today) { notifiedRef.current.add(rem._id); return; }
          // same day — mark if older than 10 min
          const remMins = toMins(rem.dueTime);
          if (nowMins - remMins > 10) notifiedRef.current.add(rem._id);
        });
        return;
      }

      // Regular interval: fire if reminder time has arrived and not already fired.
      // Allow up to 3 min late to handle interval timing jitter.
      const due = all.filter(rem => {
        if (notifiedRef.current.has(rem._id)) return false;
        if (!rem.dueDate || !rem.dueTime) return false;
        if (rem.dueDate !== today) return false;
        const remMins = toMins(rem.dueTime);
        return remMins <= nowMins && nowMins - remMins <= 3;
      });

      if (!due.length) return;
      due.forEach(rem => notifiedRef.current.add(rem._id));

      vibrate();
      playBeep();

      if ('Notification' in window && Notification.permission === 'granted') {
        due.forEach(rem => {
          new Notification(`⏰ ${rem.title}`, {
            body: [rem.customerName, rem.note].filter(Boolean).join(' · ') || 'Reminder due',
            icon: '/favicon.ico',
          });
        });
      }

      setAlerts(due);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    check(true); // initial load — mark old reminders silently
    const timer = setInterval(() => check(false), 30000); // check every 30s
    return () => clearInterval(timer);
  }, [check]);

  return <ReminderAlert reminders={alerts} onDismiss={() => setAlerts([])} />;
}
