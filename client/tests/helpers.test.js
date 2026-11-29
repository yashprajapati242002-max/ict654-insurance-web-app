import { describe, test, expect } from 'vitest';
import { formatDate, formatCurrency, getRenewalUrgency, toInternational, telLink, generateWhatsAppMessage, POLICY_TYPE_LABELS, COMPANIES } from '../src/utils/helpers';

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString();

describe('formatting', () => {
  test('dates are shown the Australian way', () => {
    expect(formatDate('2026-11-29T03:00:00Z')).toBe('29 Nov 2026');
    expect(formatDate(null)).toBe('—');
  });

  test('money is in Australian dollars', () => {
    expect(formatCurrency(2400)).toBe('$2,400');
    expect(formatCurrency(0)).toBe('$0');
    expect(formatCurrency(undefined)).toBe('—');
  });

  test('departments use Australian product names and insurers are Australian', () => {
    expect(POLICY_TYPE_LABELS.health).toBe('Private Health');
    expect(POLICY_TYPE_LABELS.motor_4w).toBe('Car');
    expect(COMPANIES).toEqual(expect.arrayContaining(['Medibank Private', 'NRMA Insurance', 'QBE']));
  });
});

describe('renewal urgency', () => {
  test('buckets match the renewal tabs', () => {
    expect(getRenewalUrgency(inDays(3))).toBe('urgent');
    expect(getRenewalUrgency(inDays(12))).toBe('soon');
    expect(getRenewalUrgency(inDays(25))).toBe('upcoming');
    expect(getRenewalUrgency(inDays(60))).toBe('normal');
  });
});

describe('phone links', () => {
  test('Australian numbers become +61 for WhatsApp', () => {
    expect(toInternational('0412 345 678')).toBe('61412345678');
    expect(toInternational('+61 2 5550 1234')).toBe('61255501234');
  });

  test('tel links keep only digits and plus', () => {
    expect(telLink('(02) 5550 1234')).toBe('tel:0255501234');
  });

  test('the WhatsApp reminder names the policy and goes to the right number', () => {
    const url = generateWhatsAppMessage({ name: 'Kasun', phone: '0412345678' }, { type: 'health', policyNumber: 'BUPA-1', company: 'Bupa', endDate: inDays(10) });
    expect(url.startsWith('https://wa.me/61412345678?text=')).toBe(true);
    const text = decodeURIComponent(url.split('text=')[1]);
    expect(text).toContain('Private Health');
    expect(text).toContain('BUPA-1');
    expect(text).toContain('PolicyNest');
  });
});
