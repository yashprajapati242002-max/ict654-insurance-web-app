/**
 * Date helpers. Every date is stored as midnight UTC of the Australian calendar
 * day, so "1 Jul 2026" never drifts to 30 Jun when a server runs in another zone.
 */
const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

function utcDate(y, m, d) {
  const date = new Date(Date.UTC(y, m, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m || date.getUTCDate() !== d) return null;
  return date;
}

/** Excel serial day number -> Date (1900 date system). */
function fromExcelSerial(serial) {
  if (typeof serial !== 'number' || !Number.isFinite(serial) || serial < 1) return null;
  const ms = Math.round((serial - 25569) * 86400000);
  const d = new Date(ms);
  return utcDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Parse a cell that should hold a date. Accepts Date objects, Excel serials,
 * "dd/mm/yyyy", "dd-mm-yy", "yyyy-mm-dd" and month names ("APRIL", "Apr 2026").
 * Returns { date, fromText, monthOnly } or null.
 */
function parseDateCell(value, { fallbackYear } = {}) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    // exceljs returns dates as UTC midnight already
    return { date: utcDate(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()), fromText: false };
  }
  if (typeof value === 'number') {
    const date = fromExcelSerial(value);
    return date ? { date, fromText: false } : null;
  }
  const text = String(value).trim().toUpperCase();
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(text);
  if (m) {
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    let day = Number(m[1]);
    let month = Number(m[2]);
    let swapped = false;
    // "12/19/2023" can only be month-first (US style): swap and say so
    if (month > 12 && day <= 12) {
      [day, month] = [month, day];
      swapped = true;
    }
    const date = utcDate(year, month - 1, day);
    return date ? { date, fromText: true, swapped } : null;
  }
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (m) {
    const date = utcDate(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return date ? { date, fromText: true } : null;
  }
  m = /^([A-Z]{3,9})\.?\s*(\d{4})?$/.exec(text);
  if (m) {
    const idx = MONTHS.findIndex((name) => name.startsWith(m[1]) && m[1].length >= 3);
    const year = m[2] ? Number(m[2]) : fallbackYear;
    if (idx >= 0 && year) return { date: utcDate(year, idx, 1), fromText: true, monthOnly: true };
  }
  return null;
}

function startOfMonth(date) {
  return utcDate(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

function addMonths(date, n) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + n, 1));
}

function addYears(date, n) {
  return new Date(Date.UTC(date.getUTCFullYear() + n, date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date, n) {
  return new Date(date.getTime() + n * 86400000);
}

function today() {
  const now = new Date();
  return utcDate(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

function daysBetween(from, to) {
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

/**
 * Policies renew every year. The register records the month of the last
 * renewal; the next renewal is that month in the first year that is not
 * already past (the current month still counts as due).
 */
function nextRenewalDue(renewalMonth, now = today()) {
  if (!renewalMonth) return null;
  let due = startOfMonth(renewalMonth);
  const floor = startOfMonth(now);
  while (due < floor) due = addYears(due, 1);
  return due;
}

module.exports = { MONTHS, utcDate, fromExcelSerial, parseDateCell, startOfMonth, addMonths, addYears, addDays, today, daysBetween, nextRenewalDue };
