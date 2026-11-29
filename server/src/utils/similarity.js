/**
 * Jaro-Winkler string similarity (0..1). Used to match misspelt insurer,
 * product and staff names, and to flag near-duplicate customers.
 */
function jaro(a, b) {
  if (a === b) return 1;
  const lenA = a.length;
  const lenB = b.length;
  if (!lenA || !lenB) return 0;
  const window = Math.max(0, Math.floor(Math.max(lenA, lenB) / 2) - 1);
  const matchA = new Array(lenA).fill(false);
  const matchB = new Array(lenB).fill(false);
  let matches = 0;
  for (let i = 0; i < lenA; i += 1) {
    const start = Math.max(0, i - window);
    const end = Math.min(i + window + 1, lenB);
    for (let j = start; j < end; j += 1) {
      if (!matchB[j] && a[i] === b[j]) {
        matchA[i] = true;
        matchB[j] = true;
        matches += 1;
        break;
      }
    }
  }
  if (!matches) return 0;
  let transpositions = 0;
  let k = 0;
  for (let i = 0; i < lenA; i += 1) {
    if (matchA[i]) {
      while (!matchB[k]) k += 1;
      if (a[i] !== b[k]) transpositions += 1;
      k += 1;
    }
  }
  return (matches / lenA + matches / lenB + (matches - transpositions / 2) / matches) / 3;
}

function jaroWinkler(a, b, prefixScale = 0.1) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  const j = jaro(s1, s2);
  let prefix = 0;
  const max = Math.min(4, s1.length, s2.length);
  while (prefix < max && s1[prefix] === s2[prefix]) prefix += 1;
  return j + prefix * prefixScale * (1 - j);
}

/** Best match of `value` among `candidates` (array of strings). */
function bestMatch(value, candidates) {
  let best = { candidate: null, score: 0, index: -1 };
  candidates.forEach((candidate, index) => {
    const score = jaroWinkler(value, candidate);
    if (score > best.score) best = { candidate, score, index };
  });
  return best;
}

module.exports = { jaro, jaroWinkler, bestMatch };
