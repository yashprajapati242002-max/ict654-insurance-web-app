/**
 * Data-quality rules (Gantt 2.5 / backlog B02, B07): map the many spellings of
 * insurer and product names to one record. Unmapped names are flagged, never dropped.
 */
const { jaroWinkler } = require('../utils/similarity');
const { upperKey } = require('../utils/text');
const productCatalogue = require('../data/products');

const { VOCABULARY, TIERS } = productCatalogue;

// Words that carry no meaning for telling insurers apart
const INSURER_STOPWORDS = ['LIMITED', 'LTD', 'PTY', 'THE', 'COMPANY', 'CO', 'INSURANCE', 'INS', 'AUST', 'AUSTRALIA', 'AUSTRALIAN', 'HEALTH', 'FUND', 'FUNDS', 'SERVICES', 'ASSURANCE', 'PRIVATE', 'HI', 'LIFE', 'OF', 'T', 'A', '&'];
const FUZZY_STOPWORDS = INSURER_STOPWORDS.filter((w) => w.length >= 5);
const FUZZY_THRESHOLD = 0.9;

function isStopword(token) {
  if (INSURER_STOPWORDS.includes(token)) return true;
  if (token.length >= 5) return FUZZY_STOPWORDS.some((w) => jaroWinkler(token, w) >= 0.9);
  return false;
}

/**
 * Reduce an insurer name to the words that identify it.
 * "AAI LIMITED T/A SUNCORP INSURACNE" -> "SUNCORP"; "MEDIANK PRIVATE LIMITED" -> "MEDIANK"
 */
function insurerKey(raw) {
  let text = String(raw || '').toUpperCase().replace(/\.+$/, '');
  // "X LIMITED T/A Y" (trading as): the brand after T/A is what staff know
  const ta = text.split(/\bT\s*\/\s*A\b|\bTRADING AS\b/);
  if (ta.length > 1 && ta[ta.length - 1].trim()) text = ta[ta.length - 1];
  const tokens = upperKey(text).split(' ').filter(Boolean);
  const kept = tokens.filter((t) => !isStopword(t));
  return (kept.length ? kept : tokens).join(' ');
}

/**
 * Build a matcher from insurer documents ({ _id, name, aliases }).
 * Returns match(raw) -> { insurer, method: 'exact'|'fuzzy'|'unmapped'|'blank', score }.
 */
function buildInsurerMatcher(insurers) {
  const keys = [];
  for (const insurer of insurers) {
    const names = [insurer.name, insurer.legalName, ...(insurer.aliases || [])].filter(Boolean);
    for (const n of names) keys.push({ key: insurerKey(n), insurer });
  }
  const exact = new Map(keys.map((k) => [k.key, k.insurer]));
  const cache = new Map();
  return function match(raw) {
    const cleaned = String(raw || '').trim();
    if (!cleaned) return { insurer: null, method: 'blank', score: 0 };
    if (cache.has(cleaned)) return cache.get(cleaned);
    const key = insurerKey(cleaned);
    let result;
    if (exact.has(key)) {
      result = { insurer: exact.get(key), method: 'exact', score: 1 };
    } else {
      let best = { insurer: null, score: 0 };
      for (const k of keys) {
        const score = jaroWinkler(key, k.key);
        if (score > best.score) best = { insurer: k.insurer, score };
      }
      result = best.score >= FUZZY_THRESHOLD
        ? { insurer: best.insurer, method: 'fuzzy', score: Number(best.score.toFixed(3)) }
        : { insurer: null, method: 'unmapped', score: Number(best.score.toFixed(3)), suggestion: best.insurer };
    }
    cache.set(cleaned, result);
    return result;
  };
}

/** Correct each word of a product label to the closest vocabulary word. */
function productWords(raw) {
  const words = upperKey(raw).replace(/&/g, ' ').split(' ').filter(Boolean);
  return words.map((w) => {
    if (VOCABULARY.includes(w) || w.length < 4) return w;
    let best = { w, score: 0 };
    for (const v of VOCABULARY) {
      const score = jaroWinkler(w, v);
      if (score > best.score) best = { w: v, score };
    }
    return best.score >= 0.88 ? best.w : w;
  });
}

/**
 * Map a Dept label to a product. `sheetLine` (from the department sheet name)
 * is used as a hint when the label is blank or unknown.
 * Returns { product, method, tier, words }.
 */
function buildProductMatcher(products) {
  const byCode = new Map(products.map((p) => [p.code, p]));
  const rules = productCatalogue.map((p) => ({ code: p.code, match: p.match }));
  return function match(raw, sheetLine) {
    const words = productWords(raw);
    const tier = words.filter((w) => TIERS.includes(w) || ['FAMILY', 'SINGLE', 'COUPLE'].includes(w)).join(' ');
    for (const rule of rules) {
      if (rule.match.some((all) => all.every((w) => words.includes(w)))) {
        const product = byCode.get(rule.code);
        if (product) return { product, method: 'rule', tier, words };
      }
    }
    // Admin-added aliases (exact cleaned label)
    const label = words.join(' ');
    const aliased = products.find((p) => (p.aliases || []).includes(label));
    if (aliased) return { product: aliased, method: 'alias', tier, words };
    return { product: null, method: label ? 'unmapped' : 'blank', tier, words, sheetLine };
  };
}

module.exports = { insurerKey, buildInsurerMatcher, buildProductMatcher, productWords };
