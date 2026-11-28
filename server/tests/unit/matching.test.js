const { insurerKey, buildInsurerMatcher, buildProductMatcher } = require('../../src/services/matching');
const insurers = require('../../src/data/insurers').map((i, idx) => ({ ...i, _id: idx }));
const products = require('../../src/data/products');

const matchInsurer = buildInsurerMatcher(insurers);
const matchProduct = buildProductMatcher(products);

describe('insurer names', () => {
  test.each([
    ['MEDIBANK PRIVATE LIMITED', 'Medibank Private', 'exact'],
    ['MEDIBAKN PRIVATE LIMITED', 'Medibank Private', 'fuzzy'],
    ['AAI LIMITED T/A SUNCORP INSURACNE', 'Suncorp Insurance', 'exact'],
    ['INSURACE AUSTRALIA LIMITED T/A NRMA INSURANCE', 'NRMA Insurance', 'exact'],
    ['AUTO & GENERAL INS CO LTD', 'Budget Direct', 'exact'],
    ['QBE INSURANCE (AUST) LTD', 'QBE', 'exact'],
    ['HCF HEALH', 'HCF', 'exact'],
    ['YOUIII PTY LTD', 'Youi', 'fuzzy'],
    ['TFH LTD', 'Teachers Health', 'exact'],
  ])('%s -> %s', (raw, name, method) => {
    const r = matchInsurer(raw);
    expect(r.insurer && r.insurer.name).toBe(name);
    expect(r.method).toBe(method);
  });
  test('HBF and HCF are not confused', () => {
    expect(matchInsurer('HBF HEALTH LIMITED').insurer.name).toBe('HBF');
  });
  test('an unknown insurer is flagged, not guessed', () => {
    expect(matchInsurer('ACME MUTUAL').method).toBe('unmapped');
  });
  test('blank is blank', () => {
    expect(matchInsurer('  ').method).toBe('blank');
  });
  test('insurerKey keeps the brand after "trading as"', () => {
    expect(insurerKey('AAI LIMITED T/A AAMI')).toBe('AAMI');
  });
});

describe('product labels', () => {
  test.each([
    ['HOSPIATL & EXTRAS', 'HEALTH_HOSPITAL_EXTRAS'],
    ['FAMILY GOLD HOSPITAL & EXTRAS', 'HEALTH_HOSPITAL_EXTRAS'],
    ['EXTRUS ONLY', 'HEALTH_EXTRAS_ONLY'],
    ['BIKE  TPP', 'MOTOR_BIKE_TPP'],
    ['CAR COMP', 'MOTOR_CAR_COMP'],
    ['RIDESHURE', 'MOTOR_RIDESHARE'],
    ['PA', 'LIFE_PA'],
    ['WORKERS COMP', 'SME_WORKERS_COMP'],
    ['HOME & CONTENTS', 'HOME_CONTENTS'],
  ])('%s -> %s', (raw, code) => {
    expect(matchProduct(raw).product.code).toBe(code);
  });
  test('the cover tier is kept', () => {
    expect(matchProduct('FAMILY GOLD HOSPITAL & EXTRAS').tier).toBe('FAMILY GOLD');
  });
  test('unknown labels are flagged', () => {
    expect(matchProduct('MAX').method).toBe('unmapped');
  });
});
