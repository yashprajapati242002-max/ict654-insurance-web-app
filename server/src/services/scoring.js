/**
 * Explainable lead scoring (Gantt 4.2 / backlog B11).
 *
 * Every point comes from a named factor with a plain-English reason, so staff
 * can see why a lead ranks where it does. By design the score never uses age,
 * gender, postcode/suburb, state, name or cultural background: only the
 * customer's relationship with us, how urgent the opportunity is and whether
 * we can lawfully and practically contact them.
 */
const BASE = {
  RENEWAL_DUE: { points: 40, reason: 'Renewal is coming up and nobody owns it yet' },
  LAPSED: { points: 30, reason: 'Former customer who may come back' },
  FAMILY_UPSELL: { points: 25, reason: 'Others in the family already hold this cover' },
  CROSS_SELL_GAP: { points: 20, reason: 'Family has a gap in its cover' },
};

const EXCLUDED_ATTRIBUTES = ['age', 'gender', 'postcode', 'suburb', 'state', 'name', 'ethnicity'];

/**
 * facts = { rule, familyPolicies, familyPremium, daysToDue, hasValidPhone, consent ('granted'|'withdrawn'|undefined), requiresConsent }
 */
function scoreLead(facts) {
  const parts = [];
  const add = (factor, points, reason) => parts.push({ factor, points, reason });

  const base = BASE[facts.rule];
  add('Lead type', base.points, base.reason);

  const policies = facts.familyPolicies || 0;
  if (policies > 0) add('Relationship', Math.min(15, policies * 3), `Family holds ${policies} active ${policies === 1 ? 'policy' : 'policies'} with us`);

  const premium = facts.familyPremium || 0;
  if (premium >= 5000) add('Value', 15, 'Family premiums over $5,000 a year');
  else if (premium >= 2000) add('Value', 10, 'Family premiums over $2,000 a year');
  else if (premium >= 500) add('Value', 5, 'Family premiums over $500 a year');

  if (typeof facts.daysToDue === 'number') {
    if (facts.daysToDue <= 14) add('Urgency', 20, `Due in ${Math.max(0, facts.daysToDue)} days`);
    else if (facts.daysToDue <= 30) add('Urgency', 12, `Due in ${facts.daysToDue} days`);
    else if (facts.daysToDue <= 45) add('Urgency', 6, `Due in ${facts.daysToDue} days`);
  }

  if (facts.hasValidPhone) add('Contactable', 10, 'Has a valid Australian phone number');
  else add('Contactable', -20, 'No valid phone number on file');

  if (facts.requiresConsent) {
    if (facts.consent === 'granted') add('Consent', 10, 'Has agreed to hear about other products');
    else add('Consent', 0, 'Ask for marketing consent before offering anything new');
  }

  const total = parts.reduce((sum, p) => sum + p.points, 0);
  return { score: Math.max(0, Math.min(100, total)), breakdown: parts };
}

module.exports = { scoreLead, BASE, EXCLUDED_ATTRIBUTES };
