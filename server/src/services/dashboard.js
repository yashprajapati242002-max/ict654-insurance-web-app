/**
 * Dashboard figures (Gantt 4.3 / backlog B14): renewal funnel, premium by
 * insurer and product line, renewals by month and staff workload.
 * Filters: month (YYYY-MM, renewals due that month), insurer, staff member.
 */
const mongoose = require('mongoose');
const Renewal = require('../models/Renewal');
const Policy = require('../models/Policy');
const Lead = require('../models/Lead');
const { addDays, addMonths, startOfMonth, today, utcDate } = require('../utils/dates');

const { ObjectId } = mongoose.Types;

async function getDashboard({ month, insurer, staff } = {}) {
  const now = today();
  const policyFilter = { status: 'active' };
  if (insurer) policyFilter.insurer = new ObjectId(String(insurer));

  const renewalMatch = {};
  if (staff) renewalMatch.assignedTo = new ObjectId(String(staff));
  let windowStart = startOfMonth(now);
  let windowEnd = addMonths(windowStart, 12);
  if (month) {
    const [y, m] = String(month).split('-').map(Number);
    windowStart = utcDate(y, m - 1, 1);
    windowEnd = addMonths(windowStart, 1);
  }
  if (insurer) {
    const ids = await Policy.find({ insurer: policyFilter.insurer }).distinct('_id');
    renewalMatch.policy = { $in: ids };
  }
  const inWindow = { ...renewalMatch, dueDate: { $gte: windowStart, $lt: windowEnd } };
  const open = { $in: Renewal.OPEN_STATUSES };

  const [funnel, byMonth, premiumByInsurer, premiumByLine, workload, leadWorkload, kpiCounts, leadCounts] = await Promise.all([
    Renewal.aggregate([{ $match: inWindow }, { $group: { _id: '$status', count: { $sum: 1 }, premium: { $sum: { $ifNull: ['$premium', 0] } } } }]),
    Renewal.aggregate([
      { $match: inWindow },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$dueDate' } }, count: { $sum: 1 }, premium: { $sum: { $ifNull: ['$premium', 0] } }, renewed: { $sum: { $cond: [{ $eq: ['$status', 'renewed'] }, 1, 0] } } } },
      { $sort: { _id: 1 } },
    ]),
    Policy.aggregate([
      { $match: policyFilter },
      { $group: { _id: '$insurer', premium: { $sum: { $ifNull: ['$premium', 0] } }, policies: { $sum: 1 } } },
      { $lookup: { from: 'insurers', localField: '_id', foreignField: '_id', as: 'insurer' } },
      { $project: { name: { $ifNull: [{ $arrayElemAt: ['$insurer.name', 0] }, 'Not recognised'] }, premium: 1, policies: 1 } },
      { $sort: { premium: -1 } },
    ]),
    Policy.aggregate([{ $match: policyFilter }, { $group: { _id: { $ifNull: ['$line', 'UNKNOWN'] }, premium: { $sum: { $ifNull: ['$premium', 0] } }, policies: { $sum: 1 } } }, { $sort: { premium: -1 } }]),
    Renewal.aggregate([
      { $match: { ...inWindow, status: open } },
      { $group: { _id: { id: '$assignedTo', name: '$assignedToName' }, open: { $sum: 1 }, dueSoon: { $sum: { $cond: [{ $lte: ['$dueDate', addDays(now, 30)] }, 1, 0] } } } },
      { $sort: { open: -1 } },
    ]),
    Lead.aggregate([{ $match: { status: { $in: Lead.OPEN_LEAD_STATUSES }, assignedTo: { $ne: null } } }, { $group: { _id: '$assignedTo', leads: { $sum: 1 } } }]),
    Promise.all([
      Renewal.countDocuments({ ...renewalMatch, status: open }),
      Renewal.countDocuments({ ...renewalMatch, status: open, dueDate: { $gte: now, $lte: addDays(now, 30) } }),
      Renewal.countDocuments({ ...renewalMatch, status: open, dueDate: { $lt: startOfMonth(now) } }),
      Renewal.countDocuments({ ...renewalMatch, status: open, assignedTo: null }),
      Renewal.aggregate([{ $match: { ...renewalMatch, status: open, dueDate: { $gte: now, $lte: addDays(now, 90) } } }, { $group: { _id: null, premium: { $sum: { $ifNull: ['$premium', 0] } } } }]),
    ]),
    Promise.all([Lead.countDocuments({ status: { $in: Lead.OPEN_LEAD_STATUSES } }), Lead.countDocuments({ status: 'won' })]),
  ]);

  const leadsByUser = new Map(leadWorkload.map((l) => [String(l._id), l.leads]));
  const [openRenewals, dueIn30, overdue, unassigned, premium90] = kpiCounts;
  const top = premiumByInsurer.slice(0, 10);
  const rest = premiumByInsurer.slice(10);
  if (rest.length) top.push({ name: 'Others', premium: rest.reduce((s, r) => s + r.premium, 0), policies: rest.reduce((s, r) => s + r.policies, 0) });

  return {
    filters: { month: month || null, insurer: insurer || null, staff: staff || null, from: windowStart, to: windowEnd },
    kpis: { openRenewals, dueIn30, overdue, unassigned, premiumDue90: premium90[0] ? premium90[0].premium : 0, openLeads: leadCounts[0], leadsWon: leadCounts[1] },
    funnel: ['upcoming', 'contacted', 'quoted', 'renewed', 'lapsed'].map((status) => {
      const f = funnel.find((x) => x._id === status);
      return { status, count: f ? f.count : 0, premium: f ? f.premium : 0 };
    }),
    renewalsByMonth: byMonth.map((m) => ({ month: m._id, count: m.count, premium: m.premium, renewed: m.renewed })),
    premiumByInsurer: top.map((p) => ({ insurer: p.name, premium: Math.round(p.premium), policies: p.policies })),
    premiumByLine: premiumByLine.map((p) => ({ line: p._id, premium: Math.round(p.premium), policies: p.policies })),
    workload: workload.map((w) => ({ staffId: w._id.id, staff: w._id.name || (w._id.id ? 'Staff member' : 'Unassigned'), openRenewals: w.open, dueIn30: w.dueSoon, openLeads: w._id.id ? leadsByUser.get(String(w._id.id)) || 0 : 0 })),
  };
}

module.exports = { getDashboard };
