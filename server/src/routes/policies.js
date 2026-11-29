const express = require('express');
const Policy = require('../models/Policy');
const Customer = require('../models/Customer');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { upload, storeFile, removeFile } = require('../middleware/upload');
const { createCommissionsForPolicy } = require('../services/commissions');
const { commitImport } = require('../services/importer');
const { HttpError, pick, assertId, searchRegexes } = require('../utils/http');
const { RENEWAL_STATUSES } = require('../constants');
const multer = require('multer');
const config = require('../config');

const router = express.Router();
const MANAGERS = ['owner', 'manager'];
const FIELDS = ['customerId', 'type', 'company', 'policyNumber', 'productName', 'vehicleNumber', 'agentName', 'code', 'agency', 'extraBusiness', 'premium', 'startDate', 'endDate', 'sumInsured', 'notes', 'status'];
const POP = 'name phone email groupCode';

const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.uploadLimitBytes, files: 1 },
  fileFilter: (req, file, cb) => {
    const ok = /\.xlsx$/i.test(file.originalname);
    cb(ok ? null : new HttpError(400, 'Upload an .xlsx file'), ok);
  },
});

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

async function searchFilter(search, { withGroup = false } = {}) {
  const { nameRe, looseRe } = searchRegexes(search);
  const or = [{ name: nameRe }, { phone: looseRe }];
  if (withGroup) or.push({ groupCode: looseRe });
  const cids = await Customer.find({ $or: or }).distinct('_id');
  return [{ customerId: { $in: cids } }, { policyNumber: looseRe }, { vehicleNumber: looseRe }];
}

function cleanBody(body) {
  const data = pick(body, FIELDS);
  for (const k of ['premium', 'sumInsured']) if (data[k] === '' || data[k] === 'null') delete data[k];
  return data;
}

router.get('/', async (req, res) => {
  const { customerId, type, company, status, renewalDays, search } = req.query;
  const query = {};
  if (customerId) {
    assertId(customerId, 'customerId');
    query.customerId = customerId;
  }
  if (type) {
    const types = Array.isArray(type) ? type : String(type).split(',');
    query.type = types.length === 1 ? types[0] : { $in: types };
  }
  if (company) query.company = String(company);
  if (status) query.status = String(status);
  if (renewalDays) {
    query.endDate = { $gte: new Date(), $lte: daysFromNow(parseInt(renewalDays, 10) || 30) };
    query.status = 'active';
  }
  if (search) query.$or = await searchFilter(search);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 200));
  const [policies, total] = await Promise.all([
    Policy.find(query).populate('customerId', POP).sort({ endDate: 1 }).skip((page - 1) * limit).limit(limit),
    Policy.countDocuments(query),
  ]);
  res.json({ success: true, data: policies, total, page, pages: Math.ceil(total / limit) });
});

/** Import the Excel renewal register (same cleaning as the Import page). */
router.post('/import-excel', requireRole(...MANAGERS), excelUpload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'No file uploaded');
  let result;
  try {
    result = await commitImport(req.file.buffer, { user: req.user, fileName: req.file.originalname });
  } catch (err) {
    if (/zip|central directory|corrupt|end of data/i.test(err.message)) throw new HttpError(400, 'This file could not be read as an Excel workbook');
    throw err;
  }
  await audit(req, 'import', 'ImportBatch', result.batchId, `Imported ${req.file.originalname}`);
  const c = result.summary.created || {};
  const errored = result.issues.filter((i) => i.level === 'error').length;
  res.json({
    success: true,
    created: c.policies || 0,
    skipped: (c.updatedPolicies || 0) + (c.skippedNoMonth || 0),
    errored,
    errors: result.issues.filter((i) => i.level !== 'info').slice(0, 20).map((i) => `${i.sheet} row ${i.row}: ${i.message}`),
    batchId: result.batchId,
    message: `Import complete: ${c.policies || 0} new policies, ${c.updatedPolicies || 0} updated, ${errored} rows with errors.`,
  });
});

router.get('/renewals', async (req, res) => {
  const { dept = '', search = '', tab = '' } = req.query;
  const today = new Date();
  const in2 = daysFromNow(2);
  const in7 = daysFromNow(7);
  const in15 = daysFromNow(15);
  const in30 = daysFromNow(30);
  const in90 = daysFromNow(90);
  const ago90 = daysFromNow(-90);
  const extra = {};
  if (dept) extra.type = String(dept);
  if (search) extra.$or = await searchFilter(search, { withGroup: true });
  const tabs = {
    urgent: { status: 'active', endDate: { $gte: today, $lte: in7 } },
    soon: { status: 'active', endDate: { $gt: in7, $lte: in15 } },
    upcoming: { status: 'active', endDate: { $gt: in15, $lte: in30 } },
    later: { status: 'active', endDate: { $gt: in30, $lte: in90 } },
    expired: { status: 'expired', endDate: { $gte: ago90 } },
    twoday: { status: 'active', endDate: { $gte: today, $lte: in2 } },
  };
  const find = (name, filter) => Policy.find(filter).populate('customerId', POP).populate('assignedTo', 'name').sort(name === 'expired' ? { endDate: -1 } : { endDate: 1 });
  if (tab) {
    const base = tabs[tab] || { status: 'active', endDate: { $gte: today, $lte: in90 } };
    return res.json({ success: true, data: await find(tab, { ...base, ...extra }) });
  }
  const names = Object.keys(tabs);
  const lists = await Promise.all(names.map((n) => find(n, tabs[n])));
  const data = Object.fromEntries(names.map((n, i) => [n, lists[i]]));
  return res.json({ success: true, data });
});

router.get('/renewal-stats', async (req, res) => {
  const today = new Date();
  const in7 = daysFromNow(7);
  const in15 = daysFromNow(15);
  const in30 = daysFromNow(30);
  const in90 = daysFromNow(90);
  const ago90 = daysFromNow(-90);
  const window = { status: 'active', endDate: { $gte: today, $lte: in90 } };
  const [urgentCount, soonCount, upcomingCount, laterCount, expiredCount, premiumAgg, byDept] = await Promise.all([
    Policy.countDocuments({ status: 'active', endDate: { $gte: today, $lte: in7 } }),
    Policy.countDocuments({ status: 'active', endDate: { $gt: in7, $lte: in15 } }),
    Policy.countDocuments({ status: 'active', endDate: { $gt: in15, $lte: in30 } }),
    Policy.countDocuments({ status: 'active', endDate: { $gt: in30, $lte: in90 } }),
    Policy.countDocuments({ status: 'expired', endDate: { $gte: ago90 } }),
    Policy.aggregate([{ $match: window }, { $group: { _id: null, total: { $sum: '$premium' } } }]),
    Policy.aggregate([{ $match: window }, { $group: { _id: '$type', count: { $sum: 1 }, premium: { $sum: '$premium' } } }, { $sort: { count: -1 } }]),
  ]);
  res.json({ success: true, data: { urgentCount, soonCount, upcomingCount, laterCount, expiredCount, premiumAtRisk: premiumAgg[0]?.total || 0, byDept } });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const policy = await Policy.findById(req.params.id).populate('customerId', POP).populate('assignedTo', 'name');
  if (!policy) throw new HttpError(404, 'Policy not found');
  res.json({ success: true, data: policy });
});

router.post('/', upload.single('pdf'), async (req, res) => {
  const data = cleanBody(req.body);
  if (data.customerId) assertId(data.customerId, 'customerId');
  if (req.file) data.pdfUrl = (await storeFile(req.file, req.user)).url;
  const policy = await Policy.create({ ...data, createdBy: req.user._id, renewalHistory: [{ action: 'created', byName: req.user.name }] });
  await policy.populate('customerId', POP);
  try {
    await createCommissionsForPolicy(policy, req.user._id);
  } catch (err) {
    console.error('[commission] auto-create failed:', err.message);
  }
  await audit(req, 'create', 'Policy', policy._id, `Created ${policy.type} policy ${policy.policyNumber}`);
  res.status(201).json({ success: true, data: policy });
});

router.put('/:id', upload.single('pdf'), async (req, res) => {
  assertId(req.params.id);
  const data = cleanBody(req.body);
  delete data.customerId;
  if (req.file) data.pdfUrl = (await storeFile(req.file, req.user)).url;
  const policy = await Policy.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }).populate('customerId', POP);
  if (!policy) throw new HttpError(404, 'Policy not found');
  await audit(req, 'update', 'Policy', policy._id, `Updated ${Object.keys(data).join(', ')}`);
  res.json({ success: true, data: policy });
});

router.delete('/:id', requireRole(...MANAGERS), async (req, res) => {
  assertId(req.params.id);
  const policy = await Policy.findById(req.params.id);
  if (!policy) throw new HttpError(404, 'Policy not found');
  await Promise.all(policy.documents.map((d) => removeFile(d.fileId)));
  await policy.deleteOne();
  await audit(req, 'delete', 'Policy', policy._id, `Deleted policy ${policy.policyNumber}`);
  res.json({ success: true, message: 'Policy deleted' });
});

router.patch('/:id/renew', async (req, res) => {
  assertId(req.params.id);
  const policy = await Policy.findByIdAndUpdate(req.params.id, { status: 'renewed', $push: { renewalHistory: { action: 'renewed', byName: req.user.name } } }, { new: true });
  if (!policy) throw new HttpError(404, 'Policy not found');
  await audit(req, 'update', 'Policy', policy._id, 'Marked renewed');
  res.json({ success: true, data: policy, message: 'Marked as renewed' });
});

/** Renew into a new policy record: the old one is kept as "renewed". */
router.post('/:id/renew-new', async (req, res) => {
  assertId(req.params.id);
  const old = await Policy.findById(req.params.id);
  if (!old) throw new HttpError(404, 'Policy not found');
  if (!req.body.policyNumber) throw new HttpError(400, 'New policy number is required');
  old.status = 'renewed';
  old.renewalStatus = 'pending';
  old.renewalHistory.push({ action: 'renewed', byName: req.user.name, note: `New policy ${req.body.policyNumber}` });
  await old.save();
  const defaultEnd = new Date(old.endDate);
  defaultEnd.setFullYear(defaultEnd.getFullYear() + 1);
  const num = (v, fallback) => (v !== undefined && v !== null && v !== '' ? Number(v) : fallback);
  const newPolicy = await Policy.create({
    customerId: old.customerId,
    type: old.type,
    company: req.body.company || old.company,
    policyNumber: req.body.policyNumber,
    productName: old.productName,
    tier: old.tier,
    vehicleNumber: old.vehicleNumber,
    agentName: req.body.agentName || old.agentName,
    code: old.code,
    agency: old.agency,
    premium: num(req.body.premium, old.premium),
    startDate: req.body.startDate || old.endDate,
    endDate: req.body.endDate || defaultEnd,
    sumInsured: num(req.body.sumInsured, old.sumInsured),
    notes: req.body.notes || '',
    status: 'active',
    assignedTo: old.assignedTo,
    assignedToName: old.assignedToName,
    renewalHistory: [{ action: 'created', byName: req.user.name, note: `Renewal of ${old.policyNumber}` }],
    createdBy: req.user._id,
  });
  await newPolicy.populate('customerId', POP);
  try {
    await createCommissionsForPolicy(newPolicy, req.user._id);
  } catch (err) {
    console.error('[commission] auto-create on renew failed:', err.message);
  }
  await audit(req, 'renew', 'Policy', old._id, `Renewed ${old.policyNumber} as ${newPolicy.policyNumber}`);
  res.status(201).json({ success: true, data: newPolicy, message: 'Policy renewed successfully' });
});

router.patch('/:id/renewal-status', async (req, res) => {
  assertId(req.params.id);
  const { renewalStatus, renewalNote, assignToMe } = req.body;
  const policy = await Policy.findById(req.params.id);
  if (!policy) throw new HttpError(404, 'Policy not found');
  if (renewalStatus !== undefined) {
    if (!RENEWAL_STATUSES.includes(renewalStatus)) throw new HttpError(400, `Renewal status must be one of ${RENEWAL_STATUSES.join(', ')}`);
    policy.renewalHistory.push({ action: 'status', byName: req.user.name, note: `${policy.renewalStatus} → ${renewalStatus}` });
    policy.renewalStatus = renewalStatus;
  }
  if (renewalNote !== undefined) {
    policy.renewalNote = renewalNote;
    if (renewalNote) policy.renewalHistory.push({ action: 'note', byName: req.user.name, note: renewalNote });
  }
  if (assignToMe || (!policy.assignedTo && renewalStatus && renewalStatus !== 'pending')) {
    policy.assignedTo = req.user._id;
    policy.assignedToName = req.user.name;
    policy.assignedDate = new Date();
  }
  await policy.save();
  await policy.populate('customerId', POP);
  await audit(req, 'update', 'Policy', policy._id, `Renewal ${policy.renewalStatus}`);
  res.json({ success: true, data: policy });
});

/**
 * Renewal reminder. PolicyNest does not send email by itself: the reminder is
 * recorded so the team can see it was done, and staff send it from their own
 * mail or phone (an existing customer's own renewal is a service message, not marketing).
 */
router.post('/:id/remind', async (req, res) => {
  assertId(req.params.id);
  const policy = await Policy.findById(req.params.id).populate('customerId', 'name email phone');
  if (!policy) throw new HttpError(404, 'Policy not found');
  if (!policy.customerId?.email) throw new HttpError(400, 'Customer has no email');
  policy.renewalReminderSent = true;
  policy.renewalHistory.push({ action: 'reminder', byName: req.user.name, note: `Renewal reminder to ${policy.customerId.email}` });
  await policy.save();
  await audit(req, 'remind', 'Policy', policy._id, 'Renewal reminder recorded');
  res.json({ success: true, message: 'Renewal reminder recorded' });
});

router.post('/:id/documents', upload.single('file'), async (req, res) => {
  assertId(req.params.id);
  if (!req.file) throw new HttpError(400, 'No file uploaded');
  const policy = await Policy.findById(req.params.id);
  if (!policy) throw new HttpError(404, 'Policy not found');
  const { url, fileId } = await storeFile(req.file, req.user);
  policy.documents.push({ name: req.body.name || req.file.originalname || 'Document', url, fileId, uploadedAt: new Date() });
  await policy.save();
  await audit(req, 'upload', 'Policy', policy._id, `Uploaded ${req.file.originalname}`);
  res.json({ success: true, data: policy.documents[policy.documents.length - 1], message: 'Document uploaded' });
});

router.delete('/:id/documents/:docId', async (req, res) => {
  assertId(req.params.id);
  const policy = await Policy.findById(req.params.id);
  if (!policy) throw new HttpError(404, 'Policy not found');
  const doc = policy.documents.id(req.params.docId);
  if (!doc) throw new HttpError(404, 'Document not found');
  await removeFile(doc.fileId);
  doc.deleteOne();
  await policy.save();
  res.json({ success: true, message: 'Document deleted' });
});

module.exports = router;
