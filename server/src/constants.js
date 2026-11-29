/**
 * Shared lists used by the models, the importer and the API.
 * Policy types are the intermediary's "departments".
 */
const insurerList = require('./data/insurers');

const POLICY_TYPES = ['health', 'motor_2w', 'motor_4w', 'gcv', 'pa', 'life', 'term', 'other'];

const TYPE_LABELS = {
  health: 'Private Health',
  motor_2w: 'Motorcycle',
  motor_4w: 'Car',
  gcv: 'Truck & Commercial Vehicle',
  pa: 'Personal Accident',
  life: 'Life & Trauma',
  term: 'Income Protection',
  other: 'Home, Business & Other',
};

// Australian insurers (short brand names) plus "Other" for anything not on the list
const COMPANIES = [...insurerList.map((i) => i.name), 'Other'];

const ROLES = ['owner', 'manager', 'renewal_employee', 'collection_employee', 'claim_employee'];
const MANAGERS = ['owner', 'manager'];

const ROLE_LABELS = {
  owner: 'Owner',
  manager: 'Manager',
  renewal_employee: 'Renewal Staff',
  collection_employee: 'Collection Staff',
  claim_employee: 'Claim Staff',
};

const RENEWAL_STATUSES = ['pending', 'called', 'quote_sent', 'follow_up', 'not_interested'];
const POLICY_STATUSES = ['active', 'expired', 'renewed', 'cancelled'];
const PAYMENT_MODES = ['card', 'bank_transfer', 'bpay', 'direct_debit', 'cash', 'cheque'];

/** Department for a product code from data/products.js (falls back to the sheet line). */
function typeForProduct(code, line) {
  const c = String(code || '');
  if (c.startsWith('HEALTH_HOSPITAL_CASH')) return 'pa';
  if (c.startsWith('HEALTH_')) return 'health';
  if (c.startsWith('MOTOR_BIKE')) return 'motor_2w';
  if (c === 'MOTOR_TRUCK' || c === 'MOTOR_COMMERCIAL') return 'gcv';
  if (c.startsWith('MOTOR_')) return 'motor_4w';
  if (c === 'LIFE_PA') return 'pa';
  if (c.startsWith('LIFE_')) return 'life';
  if (c) return 'other';
  return { HEALTH: 'health', MOTOR: 'motor_4w', LIFE_PA: 'pa', SME: 'other', HOME: 'other' }[line] || 'other';
}

module.exports = {
  POLICY_TYPES,
  TYPE_LABELS,
  COMPANIES,
  ROLES,
  MANAGERS,
  ROLE_LABELS,
  RENEWAL_STATUSES,
  POLICY_STATUSES,
  PAYMENT_MODES,
  typeForProduct,
};
