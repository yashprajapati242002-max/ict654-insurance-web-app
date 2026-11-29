const { jaroWinkler, bestMatch } = require('../../src/utils/similarity');

describe('jaroWinkler', () => {
  test('identical strings score 1', () => {
    expect(jaroWinkler('MEDIBANK', 'MEDIBANK')).toBe(1);
  });
  test('empty strings score 0', () => {
    expect(jaroWinkler('', 'MEDIBANK')).toBe(0);
  });
  test('classic example MARTHA / MARHTA', () => {
    expect(jaroWinkler('MARTHA', 'MARHTA')).toBeCloseTo(0.961, 3);
  });
  test('typos score above 0.9, different names below', () => {
    expect(jaroWinkler('MEDIBAKN', 'MEDIBANK')).toBeGreaterThan(0.9);
    expect(jaroWinkler('HBF', 'HCF')).toBeLessThan(0.9);
  });
  test('bestMatch returns the closest candidate', () => {
    expect(bestMatch('COOPRE', ['MITCHELL', 'COOPER', 'JULIE']).candidate).toBe('COOPER');
  });
});
