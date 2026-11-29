const express = require('express');
const Customer = require('../models/Customer');
const Policy = require('../models/Policy');
const GroupDocument = require('../models/GroupDocument');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { upload, storeFile, removeFile } = require('../middleware/upload');
const { HttpError, assertId, searchRegexes } = require('../utils/http');

/** Groups = customers who share a group code (a family or a business and its people). */
const router = express.Router();
const HAS_GROUP = { groupCode: { $exists: true, $nin: [null, ''] }, mergedInto: null };
const EDIT = requireRole('owner', 'manager', 'renewal_employee');
const countType = (types) => ({ $size: { $filter: { input: '$policies', as: 'p', cond: { $in: ['$$p.type', types] } } } });

router.get('/stats', async (req, res) => {
  const [groupCount, deptStats, companyStats, monthlyPremium] = await Promise.all([
    Customer.aggregate([{ $match: HAS_GROUP }, { $group: { _id: '$groupCode' } }, { $count: 'count' }]),
    Policy.aggregate([{ $group: { _id: '$type', count: { $sum: 1 }, premium: { $sum: '$premium' } } }, { $sort: { count: -1 } }]),
    Policy.aggregate([{ $group: { _id: '$company', count: { $sum: 1 }, premium: { $sum: '$premium' } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
    Policy.aggregate([
      { $group: { _id: { year: { $year: '$endDate' }, month: { $month: '$endDate' } }, count: { $sum: 1 }, premium: { $sum: '$premium' } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 24 },
    ]),
  ]);
  res.json({ success: true, data: { totalGroups: groupCount[0]?.count || 0, deptStats, companyStats, monthlyPremium } });
});

router.get('/docs', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(200, parseInt(req.query.limit, 10) || 50);
  const filter = {};
  if (req.query.dept) filter.dept = String(req.query.dept);
  if (req.query.search) {
    const { nameRe, looseRe } = searchRegexes(req.query.search);
    filter.$or = [{ groupCode: looseRe }, { name: nameRe }];
  }
  const [docs, total, deptCounts] = await Promise.all([
    GroupDocument.find(filter).populate('uploadedBy', 'name').populate('policyId', 'policyNumber type company status').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    GroupDocument.countDocuments(filter),
    GroupDocument.aggregate([{ $group: { _id: '$dept', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);
  res.json({ success: true, data: docs, total, deptCounts, pages: Math.ceil(total / limit), page });
});

router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(200, parseInt(req.query.limit, 10) || 50);
  const { search = '', dept = '' } = req.query;
  let match = HAS_GROUP;
  if (search) {
    const esc = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const { nameRe } = searchRegexes(search);
    const codes = await Customer.find({ ...HAS_GROUP, $or: [{ groupCode: { $regex: `^${esc}`, $options: 'i' } }, { name: nameRe }] }).distinct('groupCode');
    match = { groupCode: { $in: codes }, mergedInto: null };
  }
  const deptMatch = {
    motor: { $or: [{ motor2wCount: { $gt: 0 } }, { motor4wCount: { $gt: 0 } }, { gcvCount: { $gt: 0 } }] },
    life: { lifeCount: { $gt: 0 } },
  }[dept] || (dept ? { [`${dept}Count`]: { $gt: 0 } } : null);
  const pipeline = [
    { $match: match },
    { $sort: { name: 1 } },
    { $group: { _id: '$groupCode', memberCount: { $sum: 1 }, customerIds: { $push: '$_id' }, primaryPhone: { $first: '$phone' }, headName: { $first: '$name' } } },
    { $lookup: { from: 'policies', localField: 'customerIds', foreignField: 'customerId', pipeline: [{ $project: { type: 1, status: 1, premium: 1 } }], as: 'policies' } },
    {
      $addFields: {
        policyCount: { $size: '$policies' },
        activePolicies: { $size: { $filter: { input: '$policies', as: 'p', cond: { $eq: ['$$p.status', 'active'] } } } },
        expiredPolicies: { $size: { $filter: { input: '$policies', as: 'p', cond: { $eq: ['$$p.status', 'expired'] } } } },
        totalPremium: { $reduce: { input: '$policies', initialValue: 0, in: { $add: ['$$value', { $ifNull: ['$$this.premium', 0] }] } } },
        healthCount: countType(['health']),
        motor2wCount: countType(['motor_2w']),
        motor4wCount: countType(['motor_4w']),
        gcvCount: countType(['gcv']),
        paCount: countType(['pa']),
        lifeCount: countType(['life', 'term']),
        otherCount: countType(['other']),
      },
    },
    ...(deptMatch ? [{ $match: deptMatch }] : []),
    { $sort: { policyCount: -1, _id: 1 } },
    { $facet: { data: [{ $skip: (page - 1) * limit }, { $limit: limit }, { $project: { policies: 0, customerIds: 0 } }], total: [{ $count: 'count' }] } },
  ];
  const [result] = await Customer.aggregate(pipeline);
  const total = result?.total[0]?.count || 0;
  res.json({ success: true, data: result?.data || [], total, pages: Math.ceil(total / limit), page });
});

router.get('/:code', async (req, res) => {
  const code = String(req.params.code).toUpperCase();
  const members = await Customer.find({ groupCode: code, mergedInto: null }).sort({ name: 1 });
  if (!members.length) throw new HttpError(404, 'Group not found');
  const policies = await Policy.find({ customerId: { $in: members.map((m) => m._id) } }).populate('customerId', 'name phone email').sort({ type: 1, endDate: 1 });
  const byType = {};
  for (const p of policies) (byType[p.type] = byType[p.type] || []).push(p);
  const summary = { memberCount: members.length, policyCount: policies.length, activePolicies: policies.filter((p) => p.status === 'active').length, totalPremium: policies.reduce((s, p) => s + (p.premium || 0), 0) };
  await audit(req, 'view', 'Group', code, `Viewed group ${code}`);
  res.json({ success: true, data: { groupCode: code, members, policies, byType, summary } });
});

router.put('/:code', EDIT, async (req, res) => {
  const oldCode = String(req.params.code).toUpperCase();
  const newCode = req.body.newCode ? String(req.body.newCode).trim().toUpperCase() : null;
  if (!newCode) throw new HttpError(400, 'newCode is required');
  if (newCode === oldCode) return res.json({ success: true, message: 'No change' });
  const result = await Customer.updateMany({ groupCode: oldCode }, { $set: { groupCode: newCode } });
  await GroupDocument.updateMany({ groupCode: oldCode }, { $set: { groupCode: newCode } });
  await audit(req, 'update', 'Group', oldCode, `Renamed ${oldCode} to ${newCode}`);
  return res.json({ success: true, message: `Renamed ${oldCode} → ${newCode}`, count: result.modifiedCount });
});

router.delete('/:code', requireRole('owner', 'manager'), async (req, res) => {
  const code = String(req.params.code).toUpperCase();
  const result = await Customer.updateMany({ groupCode: code }, { $unset: { groupCode: '' } });
  await audit(req, 'delete', 'Group', code, `Removed group ${code}`);
  res.json({ success: true, message: `Group ${code} deleted`, count: result.modifiedCount });
});

router.patch('/:code/reassign', EDIT, async (req, res) => {
  const { customerId, newCode } = req.body;
  if (!customerId || newCode === undefined) throw new HttpError(400, 'customerId and newCode required');
  assertId(customerId, 'customerId');
  const customer = await Customer.findByIdAndUpdate(customerId, { $set: { groupCode: String(newCode).trim().toUpperCase() } }, { new: true });
  if (!customer) throw new HttpError(404, 'Customer not found');
  await audit(req, 'update', 'Customer', customer._id, `Moved to group ${customer.groupCode}`);
  res.json({ success: true, data: customer });
});

router.get('/:code/documents', async (req, res) => {
  const docs = await GroupDocument.find({ groupCode: String(req.params.code).toUpperCase() }).populate('uploadedBy', 'name').populate('policyId', 'policyNumber type company status endDate').sort({ dept: 1, createdAt: -1 });
  const byDept = {};
  for (const d of docs) (byDept[d.dept] = byDept[d.dept] || []).push(d);
  res.json({ success: true, data: docs, byDept });
});

router.post('/:code/documents', upload.single('file'), async (req, res) => {
  const code = String(req.params.code).toUpperCase();
  if (!req.file) throw new HttpError(400, 'No file uploaded');
  if (!(await Customer.exists({ groupCode: code }))) throw new HttpError(404, 'Group not found');
  const { url, fileId } = await storeFile(req.file, req.user);
  const doc = await GroupDocument.create({ groupCode: code, name: req.body.name || req.file.originalname || 'Document', dept: req.body.dept || 'general', policyId: req.body.policyId || null, url, fileId, uploadedBy: req.user._id });
  await audit(req, 'upload', 'Group', code, `Uploaded ${doc.name}`);
  res.status(201).json({ success: true, data: doc, message: 'Document uploaded' });
});

router.delete('/:code/documents/:docId', async (req, res) => {
  assertId(req.params.docId, 'docId');
  const doc = await GroupDocument.findById(req.params.docId);
  if (!doc) throw new HttpError(404, 'Document not found');
  await removeFile(doc.fileId);
  await doc.deleteOne();
  res.json({ success: true, message: 'Document deleted' });
});

module.exports = router;
