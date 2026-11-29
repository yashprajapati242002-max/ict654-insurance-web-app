const express = require('express');
const AuditLog = require('../models/AuditLog');
const { requireRole } = require('../middleware/auth');
const { paging, assertId } = require('../utils/http');

const router = express.Router();
router.use(requireRole('owner', 'manager'));

router.get('/', async (req, res) => {
  const { limit, skip, page } = paging(req.query, 50);
  const filter = {};
  if (req.query.user) {
    assertId(req.query.user, 'user');
    filter.user = req.query.user;
  }
  if (req.query.entity) filter.entity = req.query.entity;
  if (req.query.entityId) filter.entityId = String(req.query.entityId);
  if (req.query.action) filter.action = req.query.action;
  const [entries, total] = await Promise.all([AuditLog.find(filter).sort({ at: -1 }).skip(skip).limit(limit), AuditLog.countDocuments(filter)]);
  res.json({ entries, total, page, limit });
});

module.exports = router;
