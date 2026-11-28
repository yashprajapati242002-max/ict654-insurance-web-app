/**
 * Lead engine (Gantt 4.1 / backlog B10): finds opportunities in our own data.
 *
 * Rules
 *  RENEWAL_DUE     an open renewal due within 45 days that nobody owns
 *  LAPSED          a policy that lapsed or was cancelled, or was not actioned last cycle
 *  CROSS_SELL_GAP  a family that holds health but no motor cover, or motor but no health
 *  FAMILY_UPSELL   a family member without a cover (health or PA) that others in the family hold
 *
 * Each lead records the rule that created it and plain-word reasons. Leads are
 * shown to staff; nothing is ever sent to a customer automatically.
 */
const Customer = require('../models/Customer');
const Policy = require('../models/Policy');
const Renewal = require('../models/Renewal');
const Lead = require('../models/Lead');
const Consent = require('../models/Consent');
const { scoreLead } = require('./scoring');
const { daysBetween, today, addDays } = require('../utils/dates');
const { LINES } = require('../data/products');

const RENEWAL_WINDOW_DAYS = 45;

/** Pure part: build lead candidates from plain data (easy to unit test). */
function findCandidates({ customers, policies, renewals, consents, now = today() }) {
  const customerById = new Map(customers.map((c) => [String(c._id), c]));
  const byFamily = new Map();
  for (const c of customers) {
    const key = String(c.family || c._id);
    if (!byFamily.has(key)) byFamily.set(key, { members: [], policies: [], premium: 0 });
    byFamily.get(key).members.push(c);
  }
  const familyOf = (customerId) => {
    const c = customerById.get(String(customerId));
    return c ? byFamily.get(String(c.family || c._id)) : null;
  };
  for (const p of policies) {
    const fam = familyOf(p.customer);
    if (!fam) continue;
    fam.policies.push(p);
    if (p.status === 'active' && p.premium) fam.premium += p.premium;
  }
  const activeCount = (fam) => fam.policies.filter((p) => p.status === 'active').length;
  const hasPhone = (c) => (c.phones || []).some((p) => p.valid);
  const consentOf = (c) => {
    const cur = consents.get(String(c._id)) || {};
    if (Object.values(cur).includes('withdrawn') && !Object.values(cur).includes('granted')) return 'withdrawn';
    return cur.phone || cur.sms || cur.email;
  };

  const out = [];
  const push = (c, rule, ruleKey, title, reasons, extra = {}) => {
    const fam = familyOf(c._id);
    const requiresConsent = rule !== 'RENEWAL_DUE';
    const consent = consentOf(c);
    if (requiresConsent && consent === 'withdrawn') return; // unsubscribed: never shown as a sales lead
    const { score, breakdown } = scoreLead({ rule, familyPolicies: activeCount(fam), familyPremium: fam.premium, daysToDue: extra.daysToDue, hasValidPhone: hasPhone(c), consent, requiresConsent });
    out.push({ customer: c._id, family: c.family, rule, ruleKey, title, reasons, suggestedLine: extra.suggestedLine, requiresConsent, score, scoreBreakdown: breakdown });
  };

  const policyById = new Map(policies.map((p) => [String(p._id), p]));

  // RENEWAL_DUE
  for (const r of renewals) {
    if (!['upcoming'].includes(r.status) || r.assignedTo) continue;
    const days = daysBetween(now, new Date(r.dueDate));
    if (days > RENEWAL_WINDOW_DAYS) continue;
    const c = customerById.get(String(r.customer));
    if (!c) continue;
    const policy = policyById.get(String(r.policy));
    const what = policy && policy.productName ? policy.productName : 'Policy';
    push(c, 'RENEWAL_DUE', String(r._id), `${what} renewal due${days < 0 ? ' (overdue)' : ''}`, [days < 0 ? `Was due ${-days} days ago` : `Due in ${days} days`, 'No staff member is assigned'], { daysToDue: days });
  }

  // LAPSED
  const notActioned = new Set(renewals.filter((r) => (r.flags || []).includes('Not actioned last cycle')).map((r) => String(r.policy)));
  for (const p of policies) {
    const lapsed = ['lapsed', 'cancelled'].includes(p.status);
    if (!lapsed && !notActioned.has(String(p._id))) continue;
    const c = customerById.get(String(p.customer));
    if (!c) continue;
    const what = p.productName || 'Policy';
    push(c, 'LAPSED', String(p._id), `Win back: ${what}`, [lapsed ? `Policy is ${p.status}` : 'Last renewal had no premium and no staff member recorded, so it may not have renewed']);
  }

  // CROSS_SELL_GAP and FAMILY_UPSELL work on family groups of people (not businesses)
  for (const fam of byFamily.values()) {
    const people = fam.members.filter((m) => !m.isBusiness);
    if (!people.length) continue;
    const active = fam.policies.filter((p) => p.status === 'active');
    const lines = new Set(active.map((p) => p.line));
    const lead = [...people].sort((a, b) => active.filter((p) => String(p.customer) === String(b._id)).length - active.filter((p) => String(p.customer) === String(a._id)).length)[0];
    const familyKey = String(lead.family || lead._id);
    if (lines.has('HEALTH') && !lines.has('MOTOR')) {
      push(lead, 'CROSS_SELL_GAP', `${familyKey}:MOTOR`, 'Offer motor insurance', ['Family holds private health cover with us', 'No car or motorcycle policy with us'], { suggestedLine: 'MOTOR' });
    }
    if (lines.has('MOTOR') && !lines.has('HEALTH')) {
      push(lead, 'CROSS_SELL_GAP', `${familyKey}:HEALTH`, 'Offer private health cover', ['Family insures a vehicle with us', 'No private health policy with us'], { suggestedLine: 'HEALTH' });
    }
    if (people.length < 2) continue;
    for (const line of ['HEALTH', 'LIFE_PA']) {
      const holders = people.filter((m) => active.some((p) => p.line === line && String(p.customer) === String(m._id)));
      if (!holders.length) continue;
      for (const m of people) {
        if (holders.includes(m)) continue;
        push(m, 'FAMILY_UPSELL', `${m._id}:${line}`, `Offer ${LINES[line].toLowerCase()} cover`, [`${holders.length} other family member${holders.length > 1 ? 's hold' : ' holds'} ${LINES[line].toLowerCase()} cover with us`, `${m.fullName} has none`], { suggestedLine: line });
      }
    }
  }
  return out;
}

/** Load data, run the rules and save leads. Open leads are refreshed; closed ones are left alone. */
async function generateLeads({ now = today() } = {}) {
  const [customers, policies, renewals] = await Promise.all([
    Customer.find({ mergedInto: null, active: true }).select('family fullName phones isBusiness').lean(),
    Policy.find({}).select('customer line status premium product').populate('product', 'name').lean(),
    Renewal.find({ status: { $in: Renewal.OPEN_STATUSES }, dueDate: { $lte: addDays(now, 400) } }).select('policy customer dueDate status assignedTo flags').lean(),
  ]);
  for (const p of policies) p.productName = p.product ? p.product.name : undefined;
  const consents = await Consent.currentFor(customers.map((c) => c._id));
  const candidates = findCandidates({ customers, policies, renewals, consents, now });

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
  // Unworked leads whose reason has gone (e.g. the renewal was assigned) are closed
  const stale = await Lead.updateMany(
    { status: 'new', assignedTo: null, $or: [{ lastGeneratedAt: { $lt: generatedAt } }, { lastGeneratedAt: null }] },
    { $set: { status: 'closed', outcome: { result: 'no_longer_applies', at: generatedAt } } },
  );
  return { candidates: candidates.length, created, refreshed, closed: stale.modifiedCount };
}

module.exports = { findCandidates, generateLeads, RENEWAL_WINDOW_DAYS };
