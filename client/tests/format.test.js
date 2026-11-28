import { describe, expect, test } from 'vitest';
import { daysUntil, formatAUD, formatDate, formatMonth, formatPhone } from '../src/lib/format';

describe('Australian formatting', () => {
  test('AUD without cents by default', () => {
    expect(formatAUD(1228)).toBe('$1,228');
    expect(formatAUD(1228.5, { cents: true })).toBe('$1,228.50');
    expect(formatAUD(null)).toBe('—');
  });
  test('dates are dd/mm/yyyy and do not shift a day', () => {
    expect(formatDate('2026-07-01T00:00:00.000Z')).toBe('01/07/2026');
    expect(formatDate(null)).toBe('—');
  });
  test('month labels', () => {
    expect(formatMonth('2026-02-01T00:00:00.000Z')).toMatch(/Feb.*2026/);
  });
  test('+61 phone display', () => {
    expect(formatPhone('+61755508725')).toBe('+61 7 5550 8725');
    expect(formatPhone('+61412345678')).toBe('+61 412 345 678');
    expect(formatPhone('')).toBe('—');
  });
  test('days until a date', () => {
    expect(daysUntil('2026-12-01T00:00:00.000Z', new Date(2026, 10, 28))).toBe(3);
  });
});
