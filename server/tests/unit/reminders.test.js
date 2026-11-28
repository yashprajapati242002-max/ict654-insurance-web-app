const { reminderStage, dueReminders } = require('../../src/services/reminders');
const { findPairs, nameScore } = require('../../src/services/duplicates');
const { utcDate } = require('../../src/utils/dates');

const now = utcDate(2026, 10, 28);
const due = (y, m, d, done = []) => ({ dueDate: utcDate(y, m, d), remindersDone: done });

describe('renewal reminders', () => {
  test('nothing more than 30 days out', () => {
    expect(reminderStage(due(2027, 0, 15), now)).toBeNull();
  });
  test('30, 14 and 7 day stages', () => {
    expect(reminderStage(due(2026, 11, 20), now).stage).toBe(30);
    expect(reminderStage(due(2026, 11, 10), now).stage).toBe(14);
    expect(reminderStage(due(2026, 11, 1), now).stage).toBe(7);
  });
  test('a ticked-off stage is not shown again', () => {
    expect(reminderStage(due(2026, 11, 20, [30]), now)).toBeNull();
    expect(reminderStage(due(2026, 11, 10, [30]), now).stage).toBe(14);
  });
  test('overdue renewals always show', () => {
    expect(reminderStage(due(2026, 10, 1, [30, 14, 7]), now)).toMatchObject({ stage: 'overdue', days: -27 });
  });
  test('most urgent first', () => {
    const list = dueReminders([due(2026, 11, 20), due(2026, 10, 1), due(2026, 11, 1)], now);
    expect(list.map((x) => x.reminder.stage)).toEqual(['overdue', 7, 30]);
  });
});

describe('duplicate customers', () => {
  const c = (id, family, nameKey) => ({ _id: id, family, nameKey });
  test('near-identical names in the same family are paired', () => {
    const pairs = findPairs([c(1, 'F1', 'NUWAN GLENN THAPA'), c(2, 'F1', 'NUWAN G THAPA'), c(3, 'F1', 'MANDEEP MASON THAPA')]);
    expect(pairs).toHaveLength(1);
    expect([pairs[0].a._id, pairs[0].b._id]).toEqual([1, 2]);
  });
  test('the same name in different families is not paired', () => {
    expect(findPairs([c(1, 'F1', 'KASUN NAIR'), c(2, 'F2', 'KASUN NAIR')])).toHaveLength(0);
  });
  test('typos score high, different people low', () => {
    expect(nameScore('FATIMA LINDA ABOUD', 'FATIMA LINDA ABOUDD')).toBeGreaterThan(0.92);
    expect(nameScore('FATIMA LINDA ABOUD', 'AHMAD OLIVER ABOUD')).toBeLessThan(0.92);
  });
});
