const { parsePhones, splitCell, stateFromPhone } = require('../../src/utils/phone');

describe('Australian phone parsing', () => {
  test('a single landline becomes +61', () => {
    const [p] = parsePhones('0755508725');
    expect(p).toMatchObject({ valid: true, e164: '+61755508725', type: 'FIXED_LINE' });
  });
  test('two numbers in one cell are split and de-duplicated', () => {
    const phones = parsePhones('0870101896 , 0870104914', '0870101896');
    expect(phones.map((p) => p.e164)).toEqual(['+61870101896', '+61870104914']);
  });
  test('numbers typed together without a separator are split', () => {
    expect(splitCell('02555086920255505552')).toEqual(['0255508692', '0255505552']);
  });
  test('double commas, spaces and a stray quote are handled', () => {
    expect(parsePhones("'0270102108,, 0270108980").map((p) => p.valid)).toEqual([true, true]);
  });
  test('a 9-digit number gets its leading zero back', () => {
    const [p] = parsePhones('755508725');
    expect(p.valid).toBe(true);
    expect(p.note).toMatch(/Leading 0/);
  });
  test('mobiles are recognised', () => {
    expect(parsePhones('0412 345 678')[0]).toMatchObject({ valid: true, type: 'MOBILE', e164: '+61412345678' });
  });
  test('rubbish is flagged, not dropped', () => {
    const [p] = parsePhones('440 03456777');
    expect(p.valid).toBe(false);
    expect(p.raw).toBe('44003456777');
  });
  test('blank and "None" give no numbers', () => {
    expect(parsePhones(null, '', 'None')).toEqual([]);
  });
  test('state is guessed from the area code', () => {
    expect(stateFromPhone('+61755508725')).toBe('QLD');
    expect(stateFromPhone('+61412345678')).toBe('Unknown');
  });
});
