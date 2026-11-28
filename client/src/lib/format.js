/**
 * Australian formatting helpers (backlog B06): AUD amounts, dd/mm/yyyy dates
 * and +61 phone numbers on every screen.
 */
const aud = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 });
const audCents = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' });

export function formatAUD(value, { cents = false } = {}) {
  if (value === null || value === undefined || value === '' || Number.isNaN(Number(value))) return '—';
  return (cents ? audCents : aud).format(Number(value));
}

// Dates are stored as UTC midnight of the Australian calendar day
export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function formatMonth(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-AU', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-AU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Australia/Sydney' }).format(new Date(value));
}

/** "+61755508725" -> "+61 7 5550 8725"; mobiles "+61412345678" -> "+61 412 345 678" */
export function formatPhone(e164) {
  const s = String(e164 || '');
  const m = /^\+61(\d{9})$/.exec(s);
  if (!m) return s || '—';
  const n = m[1];
  if (n.startsWith('4') || n.startsWith('5')) return `+61 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  return `+61 ${n.slice(0, 1)} ${n.slice(1, 5)} ${n.slice(5)}`;
}

export function daysUntil(value, now = new Date()) {
  if (!value) return null;
  const d = new Date(value);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((d.getTime() - today) / 86400000);
}

export const LINE_LABELS = { HEALTH: 'Health', MOTOR: 'Motor', LIFE_PA: 'Life & PA', SME: 'Business', HOME: 'Home' };
