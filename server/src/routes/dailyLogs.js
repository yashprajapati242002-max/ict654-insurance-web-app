const express = require('express');
const DailyLog = require('../models/DailyLog');
const { requireRole } = require('../middleware/auth');
const { HttpError, sydneyDate } = require('../utils/http');

/** Each staff member's calls and activities for the day (Sydney time). */
const router = express.Router();

router.get('/today', async (req, res) => {
  const date = sydneyDate();
  const log = await DailyLog.findOneAndUpdate({ userId: req.user._id, date }, { $setOnInsert: { callsAttended: 0, activities: [] } }, { upsert: true, new: true });
  res.json({ success: true, data: log });
});

router.patch('/calls', async (req, res) => {
  const log = await DailyLog.findOneAndUpdate({ userId: req.user._id, date: sydneyDate() }, { $set: { callsAttended: Math.max(0, Number(req.body.callsAttended) || 0) } }, { upsert: true, new: true });
  res.json({ success: true, data: log });
});

router.post('/activity', async (req, res) => {
  const { action, note, time } = req.body;
  if (!action) throw new HttpError(400, 'Action required');
  const nowTime = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  const entry = { action: String(action), note: note ? String(note) : '', time: time || nowTime };
  const log = await DailyLog.findOneAndUpdate({ userId: req.user._id, date: sydneyDate() }, { $push: { activities: { $each: [entry], $position: 0 } } }, { upsert: true, new: true });
  res.json({ success: true, data: log });
});

router.delete('/activity/:activityId', async (req, res) => {
  const log = await DailyLog.findOneAndUpdate({ userId: req.user._id, date: sydneyDate() }, { $pull: { activities: { _id: req.params.activityId } } }, { new: true });
  res.json({ success: true, data: log });
});

router.get('/history', async (req, res) => {
  const logs = await DailyLog.find({ userId: req.user._id }).sort({ date: -1 }).limit(Math.min(90, parseInt(req.query.days, 10) || 7));
  res.json({ success: true, data: logs });
});

router.get('/team', requireRole('owner', 'manager'), async (req, res) => {
  const logs = await DailyLog.find({ date: sydneyDate() }).populate('userId', 'name role').sort({ callsAttended: -1 });
  res.json({ success: true, data: logs });
});

module.exports = router;
