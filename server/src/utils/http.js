class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Keep only the listed keys that are present in `body`. */
function pick(body, keys) {
  const out = {};
  for (const key of keys) {
    if (body && Object.prototype.hasOwnProperty.call(body, key)) out[key] = body[key];
  }
  return out;
}

function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}`);
}

/** Read ?page=&limit= with sensible bounds. */
function paging(query, defaultLimit = 25) {
  const limit = Math.min(200, Math.max(1, Number(query.limit) || defaultLimit));
  const page = Math.max(1, Number(query.page) || 1);
  return { limit, page, skip: (page - 1) * limit };
}

const mongoose = require('mongoose');

function assertId(id, label = 'id') {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, `Invalid ${label}`);
}

module.exports = { HttpError, pick, requireFields, paging, assertId };

/** Today's date in Sydney as YYYY-MM-DD (the business works on Australian time). */
function sydneyDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Case-insensitive regexes for search: names match from the start of a word, codes and numbers anywhere. */
function searchRegexes(text) {
  const esc = String(text).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return { nameRe: { $regex: `\\b${esc}`, $options: 'i' }, looseRe: { $regex: esc, $options: 'i' } };
}

module.exports.sydneyDate = sydneyDate;
module.exports.searchRegexes = searchRegexes;
