/**
 * Near-duplicate customers inside a family group (Gantt 3.3 / backlog B04).
 * Pairs are suggested to staff; nothing is merged automatically.
 */
const Customer = require('../models/Customer');
const Policy = require('../models/Policy');
const Renewal = require('../models/Renewal');
const { jaroWinkler } = require('../utils/similarity');

const THRESHOLD = 0.92;

function nameScore(a, b) {
  if (a === b) return 1;
  const ta = a.split(' ');
  const tb = b.split(' ');
  // Same first and last word ("KASUN NAIR" vs "KASUN J NAIR") counts as very close
  if (ta[0] === tb[0] && ta[ta.length - 1] === tb[tb.length - 1] && ta.length !== tb.length) return 0.95;
  return jaroWinkler(a, b);
}

/** Group customers by family and return likely duplicate pairs, best first. */
function findPairs(customers, threshold = THRESHOLD) {
  const byFamily = new Map();
  for (const c of customers) {
    const key = String(c.family || 'none');
    if (!byFamily.has(key)) byFamily.set(key, []);
    byFamily.get(key).push(c);
  }
  const pairs = [];
  for (const members of byFamily.values()) {
    for (let i = 0; i < members.length; i += 1) {
      for (let j = i + 1; j < members.length; j += 1) {
        const score = nameScore(members[i].nameKey || '', members[j].nameKey || '');
        if (score >= threshold) pairs.push({ a: members[i], b: members[j], score: Number(score.toFixed(3)) });
      }
    }
  }
  return pairs.sort((x, y) => y.score - x.score);
}

async function suggestDuplicates({ limit = 100 } = {}) {
  const customers = await Customer.find({ mergedInto: null, family: { $ne: null } }).select('family fullName nameKey phones').populate('family', 'code').lean();
  return findPairs(customers).slice(0, limit);
}

/**
 * Merge `sourceId` into `targetId`: policies and renewals move to the target,
 * phone numbers are combined, and the source is kept (marked merged) so the
 * full history of both records stays.
 */
async function mergeCustomers(sourceId, targetId) {
  const [source, target] = await Promise.all([Customer.findById(sourceId), Customer.findById(targetId)]);
  if (!source || !target) throw Object.assign(new Error('Customer not found'), { status: 404 });
  if (String(source._id) === String(target._id)) throw Object.assign(new Error('Cannot merge a customer into itself'), { status: 400 });
  if (source.mergedInto) throw Object.assign(new Error('This customer was already merged'), { status: 409 });

  const have = new Set(target.phones.map((p) => p.e164 || p.raw));
  for (const p of source.phones) if (!have.has(p.e164 || p.raw)) target.phones.push(p);
  if (!target.email && source.email) target.email = source.email;
  target.notes = [target.notes, source.notes && `From merged record ${source.fullName}: ${source.notes}`].filter(Boolean).join('\n');

  const moved = {
    policies: (await Policy.updateMany({ customer: source._id }, { customer: target._id })).modifiedCount,
    renewals: (await Renewal.updateMany({ customer: source._id }, { customer: target._id })).modifiedCount,
  };
  // Leads and consents are added in Sprint 3; move them too when those models exist
  for (const name of ['Lead', 'Consent']) {
    // eslint-disable-next-line global-require
    const Model = require('mongoose').models[name];
    if (Model) moved[name.toLowerCase()] = (await Model.updateMany({ customer: source._id }, { customer: target._id })).modifiedCount;
  }
  source.mergedInto = target._id;
  source.active = false;
  await Promise.all([source.save(), target.save()]);
  return { target, moved };
}

module.exports = { findPairs, suggestDuplicates, mergeCustomers, nameScore };
