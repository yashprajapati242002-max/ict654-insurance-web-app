/** Text clean-up helpers shared by the importer and the matching rules. */

const TITLES = ['DR', 'MRS', 'MR', 'MS', 'MISS', 'PROF'];
const BUSINESS_WORDS = ['PTY', 'LTD', '& CO', 'TRUST', 'SERVICES', 'GROUP', 'HOLDINGS', 'TILING', 'CAFE', 'CONSTRUCTIONS', 'TRANSPORT', 'TRADING', 'ENTERPRISES', 'SOLUTIONS', 'PLUMBING', 'ELECTRICAL', 'CLEANING', 'BAKERY', 'MOTORS', 'STORE', 'AUSTRALIA', 'PARTNERS', 'CO.'];

function clean(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

function upperKey(value) {
  return clean(value)
    .toUpperCase()
    .replace(/[^A-Z0-9& ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "MRS fatima  LINDA aboud" -> { title: 'MRS', name: 'Fatima Linda Aboud', key: 'FATIMA LINDA ABOUD' } */
function splitTitle(raw) {
  const text = clean(raw);
  const parts = text.split(' ');
  let title = '';
  if (parts.length > 1 && TITLES.includes(parts[0].toUpperCase().replace('.', ''))) {
    title = parts.shift().toUpperCase().replace('.', '');
  }
  const rest = parts.join(' ');
  return { title, name: titleCase(rest), key: upperKey(rest) };
}

function titleCase(value) {
  return clean(value)
    .toLowerCase()
    .replace(/(^|[\s\-'(&/])([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase());
}

function looksLikeBusiness(name) {
  const key = ` ${upperKey(name)} `;
  return BUSINESS_WORDS.some((w) => key.includes(` ${w} `) || key.endsWith(` ${w}`)) || /\b(PTY|LTD|INC)\b/.test(key);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { clean, upperKey, splitTitle, titleCase, looksLikeBusiness, escapeRegex };
