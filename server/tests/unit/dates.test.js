const { parseDateCell, fromExcelSerial, nextRenewalDue, utcDate } = require('../../src/utils/dates');

describe('date parsing', () => {
  test('Australian text dates are day first', () => {
    expect(parseDateCell('05/11/2025').date.toISOString()).toBe('2025-11-05T00:00:00.000Z');
  });
  test('impossible dates are rejected', () => {
    expect(parseDateCell('31/02/2026')).toBeNull();
  });
  test('Excel serial numbers convert', () => {
    expect(fromExcelSerial(46204).toISOString().slice(0, 10)).toBe('2026-07-01');
  });
  test('Date objects keep their calendar day', () => {
    expect(parseDateCell(new Date(Date.UTC(2026, 6, 10))).date.toISOString()).toBe('2026-07-10T00:00:00.000Z');
  });
  test('a month name uses the fallback year', () => {
    expect(parseDateCell('APRIL', { fallbackYear: 2026 })).toMatchObject({ monthOnly: true });
    expect(parseDateCell('APRIL', { fallbackYear: 2026 }).date.toISOString()).toBe('2026-04-01T00:00:00.000Z');
  });
  test('words are not dates', () => {
    expect(parseDateCell('LAURA')).toBeNull();
  });
});

describe('nextRenewalDue', () => {
  const now = utcDate(2026, 10, 28); // 28 Nov 2026
  test('a past renewal month rolls forward a year', () => {
    expect(nextRenewalDue(utcDate(2026, 1, 1), now).toISOString().slice(0, 10)).toBe('2027-02-01');
  });
  test('the current month is still due', () => {
    expect(nextRenewalDue(utcDate(2025, 10, 1), now).toISOString().slice(0, 10)).toBe('2026-11-01');
  });
  test('a future month stays', () => {
    expect(nextRenewalDue(utcDate(2027, 0, 1), now).toISOString().slice(0, 10)).toBe('2027-01-01');
  });
});
