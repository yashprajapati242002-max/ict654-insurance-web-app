const express = require('express');
const Lead = require('../models/Lead');
const Consent = require('../models/Consent');
const User = require('../models/User');
const { audit } = require('../middleware/audit');
const { generateLeads } = require('../services/leadEngine');
const { fairnessReport } = require('../services/fairness');
const { HttpError, paging, assertId } = require('../utils/http');

const router = express.Router();
const { OUTCOMES, LEAD_STATUSES } = Lead;
const CLOSING = ['contacted', 'won', 'lost', 'closed'];

router.get('/', async (req, res) => {
  const { limit, skip, page } = paging(req.query);
  const filter = {};
  if (req.query.status === 'open') filter.status = { $in: Lead.OPEN_LEAD_STATUSES };
  else if (req.query.status) filter.status = req.query.status;
  if (req.query.rule) filter.rule = req.query.rule;
  if (req.query.mine === 'true') filter.assignedTo = req.user._id;
  else if (req.query.assignedTo === 'none') filter.assignedTo = null;
  else if (req.query.assignedTo) {
    assertId(req.query.assignedTo, 'assignedTo');
    filter.assignedTo = req.query.assignedTo;
  }
  if (req.query.minScore) filter.score = { $gte: Number(req.query.minScore) };
  if (req.query.consent === 'ready') filter.requiresConsent = false;
  const [leads, total] = await Promise.all([
    Lead.find(filter).populate('customer', 'name title phone phones isBusiness groupCode').populate('policy', 'policyNumber type company endDate').populate('assignedTo', 'name').sort({ score: -1, _id: 1 }).skip(skip).limit(limit),
    Lead.countDocuments(filter),
  ]);
  // Show each lead's current consent so staff know before they pick up the phone
  const consents = await Consent.currentFor(leads.map((l) => l.customer && l.customer._id).filter(Boolean));
  res.json({ success: true, data: leads.map((l) => ({ ...l.toObject(), consent: consents.get(String(l.customer && l.customer._id)) || {} })), total, page, limit });
});

router.post('/generate', async (req, res) => {
  const result = await generateLeads();
  await audit(req, 'generate', 'Lead', null, `Lead engine: ${JSON.stringify(result)}`);
  res.json({ success: true, ...result });
});

router.get('/fairness', async (req, res) => {
  const leads = await Lead.find({ status: { $in: Lead.OPEN_LEAD_STATUSES } }).select('score customer').populate('customer', 'phones isBusiness').lean();
  res.json({ success: true, data: fairnessReport(leads) });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const lead = await Lead.findById(req.params.id).populate('customer').populate('policy', 'policyNumber type company endDate').populate('assignedTo', 'name');
  if (!lead) throw new HttpError(404, 'Lead not found');
  const consent = (await Consent.currentFor([lead.customer._id])).get(String(lead.customer._id)) || {};
  await audit(req, 'view', 'Lead', lead._id, `Viewed lead for ${lead.customer.name}`);
  res.json({ success: true, data: lead, consent });
});

/**
 * Assign a lead or record a call outcome. Body: { assignedTo?, status?, outcome?: { result, note } }
 * A lead cannot be closed without an outcome, and a marketing lead cannot be
 * marked contacted unless the customer has given consent.
 */
router.patch('/:id', async (req, res) => {
  assertId(req.params.id);
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new HttpError(404, 'Lead not found');
  const { assignedTo, status, outcome } = req.body;
  const log = (action, note) => lead.activity.push({ byName: req.user.name, action, note });

  if (assignedTo !== undefined) {
    let user = null;
    if (assignedTo) {
      assertId(assignedTo, 'assignedTo');
      user = await User.findOne({ _id: assignedTo, isActive: true });
      if (!user) throw new HttpError(400, 'Staff member not found');
    }
    lead.assignedTo = user ? user._id : null;
    if (user && lead.status === 'new') lead.status = 'assigned';
    if (!user && lead.status === 'assigned') lead.status = 'new';
    log('assigned', user ? user.name : 'nobody');
  }

  if (status !== undefined && status !== lead.status) {
    if (!LEAD_STATUSES.includes(status)) throw new HttpError(400, `Status must be one of ${LEAD_STATUSES.join(', ')}`);
    if (CLOSING.includes(status)) {
      if (!outcome || !OUTCOMES.includes(outcome.result)) throw new HttpError(400, `Record the call outcome first (${OUTCOMES.join(', ')})`);
      if (lead.requiresConsent && ['interested', 'quoted', 'sold'].includes(outcome.result)) {
        const current = (await Consent.currentFor([lead.customer])).get(String(lead.customer)) || {};
        if (!Object.values(current).includes('granted')) throw new HttpError(409, 'This customer has not given marketing consent. Record their consent before offering a new product.');
      }
      lead.outcome = { result: outcome.result, note: outcome.note, at: new Date(), by: req.user._id };
      if (outcome.result === 'do_not_contact') {
        // One step unsubscribe: withdraw every channel
        await Consent.insertMany(Consent.CHANNELS.map((channel) => ({ customer: lead.customer, channel, status: 'withdrawn', source: 'Asked not to be contacted (lead call)', recordedBy: req.user._id, recordedByName: req.user.name })));
      }
    }
    log('status', `${lead.status} → ${status}${outcome && outcome.note ? `: ${outcome.note}` : ''}`);
    lead.status = status;
  }
  await lead.save();
  await audit(req, 'update', 'Lead', lead._id, `Lead ${lead.status}${lead.outcome && lead.outcome.result ? ` (${lead.outcome.result})` : ''}`);
  res.json({ success: true, data: lead });
});

module.exports = router;
