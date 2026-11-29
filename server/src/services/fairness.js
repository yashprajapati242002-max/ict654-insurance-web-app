/**
 * Fairness check for lead scores (Gantt 4.2). The score never uses where a
 * customer lives, but location can leak in through other factors. This
 * compares average scores across rough regions (from the phone area code) and
 * between individuals and businesses, and flags a gap of more than 10 points.
 */
const { stateFromPhone } = require('../utils/phone');

const GAP_LIMIT = 10;

function groupStats(leads, groupOf) {
  const groups = new Map();
  for (const l of leads) {
    const g = groupOf(l);
    const s = groups.get(g) || { group: g, count: 0, total: 0 };
    s.count += 1;
    s.total += l.score;
    groups.set(g, s);
  }
  const rows = [...groups.values()].map((s) => ({ group: s.group, count: s.count, averageScore: Number((s.total / s.count).toFixed(1)) }));
  const big = rows.filter((r) => r.count >= 5);
  const gap = big.length > 1 ? Number((Math.max(...big.map((r) => r.averageScore)) - Math.min(...big.map((r) => r.averageScore))).toFixed(1)) : 0;
  return { rows: rows.sort((a, b) => b.count - a.count), gap, withinLimit: gap <= GAP_LIMIT };
}

/** leads: [{ score, customer: { phones, isBusiness } }] */
function fairnessReport(leads) {
  return {
    leads: leads.length,
    gapLimit: GAP_LIMIT,
    excludedFromScore: ['age', 'gender', 'postcode / suburb / state', 'name or cultural background'],
    byRegion: groupStats(leads, (l) => stateFromPhone(((l.customer && l.customer.phones) || []).find((p) => p.valid)?.e164)),
    byCustomerType: groupStats(leads, (l) => (l.customer && l.customer.isBusiness ? 'Business' : 'Individual')),
  };
}

module.exports = { fairnessReport, groupStats, GAP_LIMIT };
