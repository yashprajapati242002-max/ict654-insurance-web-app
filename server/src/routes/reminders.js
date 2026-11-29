const express = require('express');
const Reminder = require('../models/Reminder');
const { HttpError, pick, assertId } = require('../utils/http');

/** Each staff member's own to-do reminders. Nobody else can see them. */
const router = express.Router();
const FIELDS = ['title', 'note', 'dueDate', 'dueTime', 'customerName', 'customerPhone', 'priority', 'done'];

router.get('/', async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.done === 'false') filter.done = false;
  if (req.query.done === 'true') filter.done = true;
  res.json({ success: true, data: await Reminder.find(filter).sort({ dueDate: 1, createdAt: -1 }) });
});

router.post('/', async (req, res) => {
  if (!req.body.title) throw new HttpError(400, 'Title required');
  const reminder = await Reminder.create({ ...pick(req.body, FIELDS), userId: req.user._id });
  res.status(201).json({ success: true, data: reminder });
});

router.put('/:id', async (req, res) => {
  assertId(req.params.id);
  const reminder = await Reminder.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, pick(req.body, FIELDS), { new: true, runValidators: true });
  if (!reminder) throw new HttpError(404, 'Not found');
  res.json({ success: true, data: reminder });
});

router.delete('/:id', async (req, res) => {
  assertId(req.params.id);
  await Reminder.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  res.json({ success: true });
});

module.exports = router;
