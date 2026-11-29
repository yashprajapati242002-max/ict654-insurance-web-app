const { readWorkbook } = require('../../src/services/excel');
const { analyse, classifyRemarks } = require('../../src/services/importer');
const { buildWorkbook } = require('../helpers/workbook');

const refs = {
  insurers: require('../../src/data/insurers').map((x, i) => ({ ...x, _id: `ins${i}` })),
  products: require('../../src/data/products').map((x, i) => ({ ...x, _id: `prod${i}` })),
  users: [
    { _id: 'u1', name: 'Cooper Nguyen', registerAliases: ['COOPER'] },
    { _id: 'u2', name: 'Mitchell Reid', registerAliases: ['MITCHELL'] },
  ],
};

let result;
beforeAll(async () => {
  result = analyse(await readWorkbook(await buildWorkbook()), refs);
});

const byHolder = (name) => result.rows.find((r) => r.holder.key === name);

describe('reading the workbook', () => {
  test('columns are found by header, unnamed columns by content', async () => {
    const wb = await readWorkbook(await buildWorkbook());
    const master = wb.sheets.find((s) => s.name === 'Sheet1');
    const fields = master.columns.map((c) => c.field);
    expect(fields.filter((f) => f === 'phone')).toHaveLength(3); // B, D, E; C is a formula
    const motor = wb.sheets.find((s) => s.name === 'MOTOR');
    expect(motor.columns.find((c) => c.col === 2).field).toBe('remarks');
    expect(motor.columns.find((c) => c.col === 3).field).toBe('phone');
  });
});

describe('analyse', () => {
  test('a row repeated on a department sheet is merged, and its DONE kept', () => {
    const rows = result.rows.filter((r) => r.holder.key === 'MANDEEP MASON THAPA');
    expect(rows).toHaveLength(1);
    expect(rows[0].remarks.done).toBe(true);
    expect(result.summary.duplicateRowsMerged).toBe(1);
  });

  test('insurer spellings are matched', () => {
    expect(byHolder('AHMAD OLIVER ABOUD').insurer.name).toBe('Medibank Private');
    expect(byHolder('AHMAD OLIVER ABOUD').insurerMatch).toBe('fuzzy');
    expect(byHolder('ANANYA EMILY HOSSAIN').insurer.name).toBe('NRMA Insurance');
    expect(result.summary.unmappedInsurers.map((u) => u.raw)).toEqual(['ACME MUTUAL']);
  });

  test('staff names in GIVEN TO map to accounts, typos included', () => {
    expect(byHolder('AHMAD OLIVER ABOUD').assignedTo.name).toBe('Cooper Nguyen');
    expect(byHolder('MANDEEP MASON THAPA').assignedTo).toBeNull();
    expect(byHolder('MANDEEP MASON THAPA').givenTo).toBe('Jin');
  });

  test('text dates, US-style dates and month words are understood', () => {
    expect(byHolder('AHMAD OLIVER ABOUD').assignedDate.toISOString().slice(0, 10)).toBe('2026-06-30');
    const fraser = byHolder('MICHAEL FRASER');
    expect(fraser.assignedDate.toISOString().slice(0, 10)).toBe('2025-12-19');
    expect(fraser.lastRenewalMonth.toISOString().slice(0, 7)).toBe('2026-04');
    expect(fraser.flags).toEqual(expect.arrayContaining(['Month typed as text', 'Text in premium column', 'Unknown insurer']));
  });

  test('phones are split, and invalid ones reported', () => {
    expect(byHolder('MANDEEP MASON THAPA').phones.map((p) => p.e164)).toEqual(['+61870101896', '+61870104914']);
    expect(result.issues.some((i) => i.field === 'Phone' && i.row === 7)).toBe(true);
  });

  test('a row without a holder is an error and is skipped', () => {
    expect(result.summary.rowsSkipped).toBe(1);
    expect(result.issues.find((i) => i.level === 'error')).toMatchObject({ sheet: 'Sheet1', row: 9, field: 'Holder' });
  });

  test('a row without a group code gets its own family', () => {
    expect(byHolder('KINGFISHER TILING & CO').groupCode).toMatch(/^NG-/);
    expect(byHolder('KINGFISHER TILING & CO').isBusiness).toBe(true);
  });

  test('double entry remarks are flagged', () => {
    expect(byHolder('ANANYA EMILY HOSSAIN').flags).toContain('Possible double entry');
  });

  test('summary counts', () => {
    expect(result.summary).toMatchObject({ rowsRead: 10, policies: 8, families: 5 });
  });
});

describe('classifyRemarks', () => {
  test('status words', () => {
    expect(classifyRemarks(['DONE'])).toMatchObject({ done: true, notes: [] });
    expect(classifyRemarks(['OLD ENTRY 25-26'])).toMatchObject({ oldEntry: true });
    expect(classifyRemarks(['CANCEL'])).toMatchObject({ cancelled: true });
    expect(classifyRemarks(['DOUBE ENTRY']).doubleEntry).toBe(true);
    expect(classifyRemarks(['WRONG NUM / DONE'])).toMatchObject({ done: true, notes: ['WRONG NUM / DONE'] });
  });
});
