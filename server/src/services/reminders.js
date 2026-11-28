/**
 * Renewal reminders (backlog B09): 30, 14 and 7 days before the due date.
 * Reminders are worked out from the due date every time they are asked for,
 * so a server restart can never lose one. Staff tick a reminder off once handled.
 */
const config = require('../config');
const { daysBetween, today } = require('../utils/dates');

/** The reminder stage a renewal is in now, or null. */
function reminderStage(renewal, now = today()) {
  const days = daysBetween(now, new Date(renewal.dueDate));
  if (days < 0) return { days, stage: 'overdue' };
  const stages = [...config.reminderDays].sort((a, b) => a - b); // 7, 14, 30
  const current = stages.find((d) => days <= d);
  if (current === undefined) return null;
  const done = renewal.remindersDone || [];
  if (done.includes(current)) return null;
  return { days, stage: current };
}

/** Reminders due for a list of open renewals, most urgent first. */
function dueReminders(renewals, now = today()) {
  return renewals
    .map((r) => ({ renewal: r, reminder: reminderStage(r, now) }))
    .filter((x) => x.reminder)
    .sort((a, b) => a.reminder.days - b.reminder.days);
}

module.exports = { reminderStage, dueReminders };
