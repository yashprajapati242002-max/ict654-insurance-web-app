/**
 * Automatic commission entries when a policy is written or renewed.
 * Medibank business pays three parts (agent, override and contest); NRMA and
 * QBE pay one standard entry. Other insurers can be added by hand.
 */
const Commission = require('../models/Commission');

const SPLIT_COMPANIES = ['Medibank Private'];
const STANDARD_COMPANIES = ['NRMA Insurance', 'QBE'];

async function createCommissionsForPolicy(policy, createdByUserId, customer) {
  const cust = customer || policy.customerId || {};
  const snap = {
    policyId: policy._id,
    customerId: cust._id || policy.customerId,
    policyNumber: policy.policyNumber,
    policyType: policy.type,
    policyPremium: policy.premium,
    policyStart: policy.startDate,
    policyEnd: policy.endDate,
    company: policy.company,
    customerName: cust.name || '',
    customerPhone: cust.phone || '',
    createdBy: createdByUserId,
  };
  if (SPLIT_COMPANIES.includes(policy.company)) {
    await Commission.insertMany([
      { ...snap, commissionType: 'agent' },
      { ...snap, commissionType: 'ado' },
      { ...snap, commissionType: 'contest' },
    ]);
  } else if (STANDARD_COMPANIES.includes(policy.company)) {
    await Commission.create({ ...snap, commissionType: 'standard' });
  }
}

module.exports = { createCommissionsForPolicy, SPLIT_COMPANIES, STANDARD_COMPANIES };
