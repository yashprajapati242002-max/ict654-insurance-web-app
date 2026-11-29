/**
 * Lead engine: finds sales opportunities in our own data.
 *
 * Rules
 *  RENEWAL_DUE     an active policy ending within 45 days that nobody has called or owns
 *  LAPSED          a policy that expired in the last 180 days and was not renewed
 *  CROSS_SELL_GAP  a group that holds health cover but no motor, or motor but no health
 *  FAMILY_UPSELL   a group member without a cover (health or PA) that others in the group hold
 *
 * Each lead records the rule that created it and plain-word reasons. Leads are
 * shown to staff; nothing is ever sent to a customer automatically.
 */
const Customer = require('../models/Customer');
const Policy = require('../models/Policy');
const Lead = require('../models/Lead');
const Consent = require('../models/Consent');
const { scoreLead } = require('./scoring');
const { daysBetween, today, addDays } = require('../utils/dates');
const { TYPE_LABELS } = require('../constants');

const RENEWAL_WINDOW_DAYS = 45;
const LAPSED_WINDOW_DAYS = 180;
const MOTOR = ['motor_2w', 'motor_4w', 'gcv'];

/** Pure part: build lead candidates from plain data (easy to unit test). */
function findCandidates({ customers, policies, consents, now = today() }) {
  const customerById = new Map(customers.map((c) => [String(c._id), c]));
  const groupKey = (c) => c.groupCode || `solo:${c._id}`;
  const byGroup = new Map();
  for (const c of customers) {
    const key = groupKey(c);
    if (!byGroup.has(key)) byGroup.set(key, { members: [], policies: [], premium: 0 });
    byGroup.get(key).members.push(c);
  }
  const groupOf = (customerId) => {
    const c = customerById.get(String(customerId));
    return c ? byGroup.get(groupKey(c)) : null;
  };
  for (const p of policies) {
    const g = groupOf(p.customerId);
    if (!g) continue;
    g.policies.push(p);
    if (p.status === 'active' && p.premium) g.premium += p.premium;
  }
  const activeCount = (g) => g.policies.filter((p) => p.status === 'active').length;
  const hasPhone = (c) => (c.phones || []).some((p) => p.valid);
  const consentOf = (c) => {
    const cur = consents.get(String(c._id)) || {};
    if (Object.values(cur).includes('withdrawn') && !Object.values(cur).includes('granted')) return 'withdrawn';
    return cur.phone || cur.sms || cur.email;
  };

  const out = [];
  const push = (c, rule, ruleKey, title, reasons, extra = {}) => {
    const g = groupOf(c._id);
    const requiresConsent = rule !== 'RENEWAL_DUE';
    const consent = consentOf(c);
    if (requiresConsent && consent === 'withdrawn') return; // unsubscribed: never shown as a sales lead
    const { score, breakdown } = scoreLead({ rule, familyPolicies: activeCount(g), familyPremium: g.premium, daysToDue: extra.daysToDue, hasValidPhone: hasPhone(c), consent, requiresConsent });
    out.push({ customer: c._id, groupCode: c.groupCode, policy: extra.policy, rule, ruleKey, title, reasons, suggestedLine: extra.suggestedLine, requiresConsent, score, scoreBreakdown: breakdown });
  };
  const what = (p) => p.productName || TYPE_LABELS[p.type] || 'Policy';

  // Customers who already renewed a policy of the same type (a newer active one exists)
  const renewedKey = new Set(policies.filter((p) => p.status === 'active').map((p) => `${p.customerId}|${p.type}`));

  for (const p of policies) {
    const c = customerById.get(String(p.customerId));
    if (!c) continue;
    const days = daysBetween(now, new Date(p.endDate));
    // RENEWAL_DUE
    if (p.status === 'active' && days <= RENEWAL_WINDOW_DAYS && p.renewalStatus === 'pending' && !p.assignedTo) {
      push(c, 'RENEWAL_DUE', String(p._id), `${what(p)} renewal due`, [days < 0 ? `Ended ${-days} days ago` : `Ends in ${days} days`, 'No staff member has called yet'], { daysToDue: days, policy: p._id });
    }
    // LAPSED
    if (p.status === 'expired' && days >= -LAPSED_WINDOW_DAYS && !renewedKey.has(`${p.customerId}|${p.type}`)) {
      push(c, 'LAPSED', String(p._id), `Win back: ${what(p)}`, [`Policy ended ${-days} days ago and was not renewed with us`], { policy: p._id });
    }
  }

  // CROSS_SELL_GAP and FAMILY_UPSELL work on groups of people (not businesses)
  for (const g of byGroup.values()) {
    const people = g.members.filter((m) => !m.isBusiness);
    if (!people.length) continue;
    const active = g.policies.filter((p) => p.status === 'active');
    const types = new Set(active.map((p) => p.type));
    const hasMotor = MOTOR.some((t) => types.has(t));
    const count = (m) => active.filter((p) => String(p.customerId) === String(m._id)).length;
    const lead = [...people].sort((a, b) => count(b) - count(a))[0];
    const key = lead.groupCode || String(lead._id);
    if (types.has('health') && !hasMotor) {
      push(lead, 'CROSS_SELL_GAP', `${key}:MOTOR`, 'Offer car or motorcycle insurance', ['Group holds private health cover with us', 'No vehicle policy with us'], { suggestedLine: 'motor_4w' });
    }
    if (hasMotor && !types.has('health')) {
      push(lead, 'CROSS_SELL_GAP', `${key}:HEALTH`, 'Offer private health cover', ['Group insures a vehicle with us', 'No private health policy with us'], { suggestedLine: 'health' });
    }
    if (people.length < 2) continue;
    for (const type of ['health', 'pa']) {
      const holders = people.filter((m) => active.some((p) => p.type === type && String(p.customerId) === String(m._id)));
      if (!holders.length) continue;
      const label = TYPE_LABELS[type].toLowerCase();
      for (const m of people) {
        if (holders.includes(m)) continue;
        push(m, 'FAMILY_UPSELL', `${m._id}:${type}`, `Offer ${label} cover`, [`${holders.length} other family member${holders.length > 1 ? 's hold' : ' holds'} ${label} cover with us`, `${m.name} has none`], { suggestedLine: type });
      }
    }
  }
  return out;
}

/** Load data, run the rules and save leads. Open leads are refreshed; closed ones are left alone. */
async function generateLeads({ now = today() } = {}) {
  const [customers, policies] = await Promise.all([
    Customer.find({ mergedInto: null }).select('groupCode name phones isBusiness').lean(),
    Policy.find({ endDate: { $gte: addDays(now, -LAPSED_WINDOW_DAYS - 1) } }).select('customerId type status premium productName endDate renewalStatus assignedTo').lean(),
  ]);
  const consents = await Consent.currentFor(customers.map((c) => c._id));
  const candidates = findCandidates({ customers, policies, consents, now });

  const generatedAt = new Date();
  const existing = await Lead.find({}).select('rule ruleKey status').lean();
  const existingByKey = new Map(existing.map((l) => [`${l.rule}|${l.ruleKey}`, l]));
  const ops = [];
  let created = 0;
  let refreshed = 0;
  for (const c of candidates) {
    const found = existingByKey.get(`${c.rule}|${c.ruleKey}`);
    if (!found) {
      created += 1;
      ops.push({ insertOne: { document: { ...c, lastGeneratedAt: generatedAt } } });
    } else if (Lead.OPEN_LEAD_STATUSES.includes(found.status)) {
      refreshed += 1;
      ops.push({ updateOne: { filter: { _id: found._id }, update: { $set: { title: c.title, reasons: c.reasons, score: c.score, scoreBreakdown: c.scoreBreakdown, requiresConsent: c.requiresConsent, lastGeneratedAt: generatedAt } } } });
    }
  }
  if (ops.length) await Lead.bulkWrite(ops, { ordered: false });
  // Unworked leads whose reason has gone (e.g. the renewal was called) are closed
  const stale = await Lead.updateMany(
    { status: 'new', assignedTo: null, $or: [{ lastGeneratedAt: { $lt: generatedAt } }, { lastGeneratedAt: null }] },
    { $set: { status: 'closed', outcome: { result: 'no_longer_applies', at: generatedAt } } },
  );
  return { candidates: candidates.length, created, refreshed, closed: stale.modifiedCount };
}

module.exports = { findCandidates, generateLeads, RENEWAL_WINDOW_DAYS };
