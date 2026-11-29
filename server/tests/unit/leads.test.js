const { scoreLead, EXCLUDED_ATTRIBUTES } = require('../../src/services/scoring');
const { findCandidates } = require('../../src/services/leadEngine');
const { fairnessReport } = require('../../src/services/fairness');
const { utcDate, addDays } = require('../../src/utils/dates');

const now = utcDate(2026, 10, 28);
const phone = [{ valid: true, e164: '+61755508725' }];

describe('scoreLead', () => {
  test('every point has a reason and the total is clamped to 0-100', () => {
    const { score, breakdown } = scoreLead({ rule: 'RENEWAL_DUE', familyPolicies: 6, familyPremium: 9000, daysToDue: 5, hasValidPhone: true });
    expect(score).toBe(100);
    expect(breakdown.every((b) => typeof b.reason === 'string' && b.reason.length > 5)).toBe(true);
  });
  test('no phone number pulls a lead down', () => {
    const a = scoreLead({ rule: 'CROSS_SELL_GAP', hasValidPhone: true, requiresConsent: true }).score;
    const b = scoreLead({ rule: 'CROSS_SELL_GAP', hasValidPhone: false, requiresConsent: true }).score;
    expect(a - b).toBe(30);
  });
  test('consent adds points for marketing leads', () => {
    const base = { rule: 'FAMILY_UPSELL', hasValidPhone: true, requiresConsent: true };
    expect(scoreLead({ ...base, consent: 'granted' }).score).toBe(scoreLead(base).score + 10);
  });
  test('the inputs never include personal attributes', () => {
    const src = require('fs').readFileSync(require.resolve('../../src/services/scoring'), 'utf8').split('function scoreLead')[1];
    for (const attr of ['age', 'gender', 'postcode', 'suburb']) expect(src).not.toMatch(new RegExp(`facts\\.${attr}`));
    expect(EXCLUDED_ATTRIBUTES).toEqual(expect.arrayContaining(['age', 'postcode']));
  });
});

describe('lead rules', () => {
  const customers = [
    { _id: 'c1', groupCode: 'F1', name: 'Fatima Aboud', phones: phone },
    { _id: 'c2', groupCode: 'F1', name: 'Ahmad Aboud', phones: phone },
    { _id: 'c3', groupCode: 'F2', name: 'Mandeep Thapa', phones: [] },
    { _id: 'c4', groupCode: 'F3', name: 'Kingfisher Tiling & Co', isBusiness: true, phones: phone },
  ];
  const policies = [
    { _id: 'p1', customerId: 'c1', type: 'health', status: 'active', premium: 2400, endDate: addDays(now, 10), renewalStatus: 'pending' },
    { _id: 'p2', customerId: 'c3', type: 'motor_4w', status: 'active', premium: 600, endDate: addDays(now, 10), renewalStatus: 'pending', assignedTo: 'u1' },
    { _id: 'p3', customerId: 'c3', type: 'motor_2w', status: 'expired', premium: 400, endDate: addDays(now, -30), renewalStatus: 'pending' },
    { _id: 'p4', customerId: 'c4', type: 'other', status: 'active', premium: 9000, endDate: addDays(now, 100), renewalStatus: 'pending' },
  ];

  const run = (consents = new Map()) => findCandidates({ customers, policies, consents, now });
  const rules = (list) => list.map((l) => `${l.rule}:${l.customer}${l.suggestedLine ? `:${l.suggestedLine}` : ''}`).sort();

  test('each rule fires where it should', () => {
    expect(rules(run())).toEqual([
      'CROSS_SELL_GAP:c1:motor_4w',
      'CROSS_SELL_GAP:c3:health',
      'FAMILY_UPSELL:c2:health',
      'LAPSED:c3',
      'RENEWAL_DUE:c1',
    ]);
  });

  test('assigned or far-off policies are not renewal leads; businesses get no family leads', () => {
    const list = run();
    expect(list.find((l) => l.rule === 'RENEWAL_DUE' && l.customer === 'c3')).toBeUndefined();
    expect(list.find((l) => l.customer === 'c4')).toBeUndefined();
  });

  test('renewal leads are service calls; the rest need consent', () => {
    const list = run();
    expect(list.find((l) => l.rule === 'RENEWAL_DUE').requiresConsent).toBe(false);
    expect(list.filter((l) => l.rule !== 'RENEWAL_DUE').every((l) => l.requiresConsent)).toBe(true);
  });

  test('a customer who unsubscribed gets no sales leads', () => {
    const list = run(new Map([['c3', { phone: 'withdrawn', sms: 'withdrawn', email: 'withdrawn' }]]));
    expect(list.filter((l) => l.customer === 'c3')).toHaveLength(0);
  });

  test('every lead explains itself', () => {
    for (const l of run()) {
      expect(l.reasons.length).toBeGreaterThan(0);
      expect(l.scoreBreakdown.length).toBeGreaterThan(0);
    }
  });
});

describe('fairness report', () => {
  test('flags a gap bigger than 10 points between regions', () => {
    const mk = (score, e164) => ({ score, customer: { phones: [{ valid: true, e164 }], isBusiness: false } });
    const leads = [...Array(5)].map(() => mk(80, '+61255500000')).concat([...Array(5)].map(() => mk(50, '+61355500000')));
    const r = fairnessReport(leads);
    expect(r.byRegion.gap).toBe(30);
    expect(r.byRegion.withinLimit).toBe(false);
    expect(r.byCustomerType.withinLimit).toBe(true);
  });
});
