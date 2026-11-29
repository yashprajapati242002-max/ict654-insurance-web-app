/**
 * Near-duplicate customers inside a group (same group code). Pairs are
 * suggested to staff; nothing is merged automatically.
 */
const Customer = require('../models/Customer');
const Policy = require('../models/Policy');
const Lead = require('../models/Lead');
const Consent = require('../models/Consent');
const Claim = require('../models/Claim');
const Collection = require('../models/Collection');
const Commission = require('../models/Commission');
const { jaroWinkler } = require('../utils/similarity');
const { upperKey } = require('../utils/text');

const THRESHOLD = 0.92;

function nameScore(a, b) {
  if (a === b) return 1;
  const ta = a.split(' ');
  const tb = b.split(' ');
  // Same first and last word ("KASUN NAIR" vs "KASUN J NAIR") counts as very close
  if (ta[0] === tb[0] && ta[ta.length - 1] === tb[tb.length - 1] && ta.length !== tb.length) return 0.95;
  return jaroWinkler(a, b);
}

/** Group customers by group code and return likely duplicate pairs, best first. */
function findPairs(customers, threshold = THRESHOLD) {
  const byGroup = new Map();
  for (const c of customers) {
    if (!c.groupCode) continue;
    if (!byGroup.has(c.groupCode)) byGroup.set(c.groupCode, []);
    byGroup.get(c.groupCode).push(c);
  }
  const pairs = [];
  for (const members of byGroup.values()) {
    for (let i = 0; i < members.length; i += 1) {
      for (let j = i + 1; j < members.length; j += 1) {
        const a = members[i].nameKey || upperKey(members[i].name);
        const b = members[j].nameKey || upperKey(members[j].name);
        const score = nameScore(a, b);
        if (score >= threshold) pairs.push({ a: members[i], b: members[j], score: Number(score.toFixed(3)) });
      }
    }
  }
  return pairs.sort((x, y) => y.score - x.score);
}

async function suggestDuplicates({ limit = 100 } = {}) {
  const customers = await Customer.find({ mergedInto: null, groupCode: { $nin: [null, ''] } }).select('groupCode name nameKey phone').lean();
  return findPairs(customers).slice(0, limit);
}

/**
 * Merge `sourceId` into `targetId`: policies and everything linked to them
 * move to the target, phone numbers are combined, and the source is kept
 * (marked merged) so the history of both records stays.
 */
async function mergeCustomers(sourceId, targetId) {
  const [source, target] = await Promise.all([Customer.findById(sourceId), Customer.findById(targetId)]);
  if (!source || !target) throw Object.assign(new Error('Customer not found'), { status: 404 });
  if (String(source._id) === String(target._id)) throw Object.assign(new Error('Cannot merge a customer into itself'), { status: 400 });
  if (source.mergedInto) throw Object.assign(new Error('This customer was already merged'), { status: 409 });

  const have = new Set(target.phones.map((p) => p.e164 || p.raw));
  for (const p of source.phones) if (!have.has(p.e164 || p.raw)) target.phones.push(p);
  if (!target.phone && source.phone) target.phone = source.phone;
  if (!target.email && source.email) target.email = source.email;
  target.notes = [target.notes, source.notes && `From merged record ${source.name}: ${source.notes}`].filter(Boolean).join('\n');

  const moved = {};
  moved.policies = (await Policy.updateMany({ customerId: source._id }, { customerId: target._id })).modifiedCount;
  moved.claims = (await Claim.updateMany({ customerId: source._id }, { customerId: target._id })).modifiedCount;
  moved.collections = (await Collection.updateMany({ customerId: source._id }, { customerId: target._id })).modifiedCount;
  moved.commissions = (await Commission.updateMany({ customerId: source._id }, { customerId: target._id, customerName: target.name })).modifiedCount;
  moved.leads = (await Lead.updateMany({ customer: source._id }, { customer: target._id })).modifiedCount;
  moved.consents = (await Consent.updateMany({ customer: source._id }, { customer: target._id })).modifiedCount;
  source.mergedInto = target._id;
  source.groupCode = undefined;
  await Promise.all([source.save(), target.save()]);
  return { target, moved };
}

module.exports = { findPairs, suggestDuplicates, mergeCustomers, nameScore };
