/**
 * Builds a small register workbook in memory with the same layout and the same
 * kinds of mistakes as the fake dataset. No spreadsheet file is ever committed.
 */
const ExcelJS = require('exceljs');

const d = (y, m, day) => new Date(Date.UTC(y, m - 1, day));

const MASTER = [
  ['GROUP CODE ', null, null, 'Phone', 'Phone', 'CODE', 'AGENCY', 'Dept', 'Holder', 'Company', 'Vehicle', 'GIVEN TO', 'GIVEN DATE', 'NEW TOTAL', 'MONTH'],
  ['AIL', '0755508725', { formula: 'LEFT(D2,10)' }, '0755508725', '0755508725', 'CHARLIE', 'NABIL', 'HOSPIATL & EXTRAS', 'FATIMA LINDA ABOUD', 'MEDIBANK PRIVATE LIMITED', null, 'COOPER', d(2026, 7, 10), 1228, d(2026, 7, 1)],
  ['AIL', '0755508725', { formula: 'LEFT(D3,10)' }, '0755508725', '0755508725', 'TH01A', 'NABIL', 'HOSPITAL & EXTRAS', 'AHMAD OLIVER ABOUD', 'MEDIBAKN PRIVATE LIMITED', null, 'COOPRE', '30/06/2026', 9158, d(2026, 7, 1)],
  ['TVJ1', '0870101896', { formula: 'LEFT(D4,10)' }, '0870101896 , 0870104914', '0870101896 , 0870104914', 'WV06M', 'NABIL', 'CAR TPP', 'MANDEEP MASON THAPA', 'AAI LIMITED T/A AAMI', '2BVU199', 'JIN', d(2026, 2, 3), 307, d(2026, 2, 1)],
  ['TVJ1', '0870101896', { formula: 'LEFT(D5,10)' }, '0870101896', '0870101896', 'CRAIG', 'NABIL', 'PA', 'NUWAN GLENN THAPA', 'TAL LIFE LIMITED', null, null, null, null, d(2026, 2, 1)],
  ['TVJ1', '0870101896', { formula: 'LEFT(D6,10)' }, '0870101896', '0870101896', 'CRAIG', 'NABIL', 'PA', 'NUWAN G THAPA', 'TAL LIFE LIMITED', null, 'MITCHELL', d(2026, 3, 2), 410, d(2026, 3, 1)],
  ['FJ2', '440 03456777', { formula: 'LEFT(D7,10)' }, '440 03456777', '440 03456777', 'SAM', 'NABIL', 'EXTRUS ONLY', 'MICHAEL FRASER', 'ACME MUTUAL', null, 'MITCHELL', '12/19/2025', 'LAURA', 'APRIL'],
  [null, '0355501310', { formula: 'LEFT(D8,10)' }, '0355501310', '0355501310', 'SAM', 'NABIL', 'BUSINESS PACK', 'KINGFISHER TILING & CO', 'QBE INSURANCE (AUST) LTD', null, 'MITCHELL', d(2025, 11, 21), 41371, d(2025, 12, 1)],
  ['BAD', '0255500000', { formula: 'LEFT(D9,10)' }, '0255500000', '0255500000', 'SAM', 'NABIL', 'CAR COMP', null, 'NRMA', null, null, null, null, d(2026, 1, 1)],
];

const MOTOR = [
  ['GROUP CODE ', null, null, 'Vehicle', 'CODE', 'AGENCY', 'Dept', 'Holder', 'Company', 'Vehicle', 'GIVEN TO', 'GIVEN DATE', 'NEW TOTAL', 'MONTH'],
  ['TVJ1', 'DONE', '0870101896', '2BVU199', 'WV06M', 'NABIL', 'CAR TPP', 'MANDEEP MASON THAPA', 'AAMI INSURANCE', '2BVU199', 'JIN', d(2026, 2, 3), 307, d(2026, 2, 1)],
  ['HTH3', 'DOUBLE ENTRY DOUBT', '0255508488', 'XK38GJ', 'JAMIE', 'NABIL', 'BIKE COMP', 'ANANYA EMILY HOSSAIN', 'NRMAA', 'XK38GJ', 'JIN', d(2026, 3, 11), 397, d(2026, 3, 1)],
];

async function buildWorkbook({ master = MASTER, motor = MOTOR } = {}) {
  const wb = new ExcelJS.Workbook();
  const add = (name, rows) => {
    const ws = wb.addWorksheet(name);
    rows.forEach((r) => ws.addRow(r));
  };
  add('Sheet1', master);
  add('MOTOR', motor);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

module.exports = { buildWorkbook, MASTER, MOTOR };
