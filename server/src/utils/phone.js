/**
 * Australian phone clean-up (backlog B03). A spreadsheet cell can hold two or
 * three numbers, spaces/hyphens, numbers that lost their leading zero, numbers
 * Excel turned into scientific notation and words typed next to numbers.
 * Every number is stored separately in E.164 (+61...) and flagged when invalid.
 */
const { parsePhoneNumberFromString } = require('libphonenumber-js/max');

function expandScientific(text) {
  // "4.4e+08" or "7.96362202" (a number Excel showed as 7.96E+09 and got re-typed)
  return text.replace(/\b\d+(?:\.\d+)?e\+?\d+\b/gi, (m) => {
    const n = Number(m);
    return Number.isFinite(n) ? String(Math.round(n)) : m;
  });
}

/** Split one cell into candidate number strings (digits only). */
function splitCell(raw) {
  if (raw === null || raw === undefined) return [];
  let text = String(raw).trim();
  if (!text || /^none$/i.test(text)) return [];
  text = expandScientific(text);
  const chunks = text
    .split(/[,;/&|]|\bor\b|\band\b|\s{2,}|\n/i)
    .map((c) => c.replace(/[^\d+]/g, ''))
    .filter(Boolean);
  const out = [];
  for (const chunk of chunks) {
    const digits = chunk.replace(/^\+61/, '0').replace(/\D/g, '');
    // Two or three 10-digit numbers typed together without a separator
    if (digits.length >= 20 && digits.startsWith('0')) {
      const parts = digits.match(/0\d{9}/g) || [];
      if (parts.join('').length === digits.length) {
        out.push(...parts);
        continue;
      }
    }
    out.push(digits);
  }
  return out;
}

/** Parse one number. Returns { raw, e164, display, type, valid, note }. */
function parseNumber(digits) {
  let candidate = digits;
  let note = '';
  if (candidate.length === 9 && !candidate.startsWith('0')) {
    candidate = `0${candidate}`;
    note = 'Leading 0 added';
  }
  if (candidate.startsWith('61') && candidate.length === 11) candidate = `0${candidate.slice(2)}`;
  const parsed = parsePhoneNumberFromString(candidate, 'AU');
  const valid = Boolean(parsed && parsed.isValid() && candidate.length === 10);
  return {
    raw: digits,
    e164: valid ? parsed.number : '',
    display: valid ? parsed.formatInternational() : digits,
    type: valid ? (parsed.getType() || 'UNKNOWN') : 'INVALID',
    valid,
    note: valid ? note : 'Not a valid Australian number',
  };
}

/** Parse every number in a cell, de-duplicated by E.164. */
function parsePhones(...cells) {
  const seen = new Set();
  const result = [];
  for (const cell of cells) {
    for (const digits of splitCell(cell)) {
      if (!digits) continue;
      const parsed = parseNumber(digits);
      const key = parsed.e164 || `raw:${parsed.raw}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(parsed);
    }
  }
  return result;
}

/** Display helper for +61 numbers: "+61 7 5550 8725". */
function formatAU(e164) {
  const parsed = parsePhoneNumberFromString(String(e164 || ''), 'AU');
  return parsed ? parsed.formatInternational() : String(e164 || '');
}

/** Rough state from the area code, used only for the fairness check (never in scoring). */
function stateFromPhone(e164) {
  const m = /^\+61([2378])/.exec(e164 || '');
  if (!m) return 'Unknown';
  return { 2: 'NSW/ACT', 3: 'VIC/TAS', 7: 'QLD', 8: 'SA/WA/NT' }[m[1]];
}

module.exports = { splitCell, parseNumber, parsePhones, formatAU, stateFromPhone };
