/**
 * Read a multi-sheet register workbook into plain records (Gantt 3.1).
 * Columns are found by their header names, not fixed positions, so a sheet
 * with extra, missing or re-ordered columns still imports. Unnamed columns are
 * classified by their content (phone numbers, formulas or remarks).
 */
const ExcelJS = require('exceljs');
const { clean, upperKey } = require('../utils/text');

const HEADER_MAP = {
  'GROUP CODE': 'groupCode',
  GROUP: 'groupCode',
  PHONE: 'phone',
  MOBILE: 'phone',
  CODE: 'referrer',
  AGENCY: 'agency',
  DEPT: 'dept',
  PRODUCT: 'dept',
  HOLDER: 'holder',
  'POLICY HOLDER': 'holder',
  COMPANY: 'company',
  INSURER: 'company',
  VEHICLE: 'vehicle',
  REGO: 'vehicle',
  'GIVEN TO': 'givenTo',
  'GIVEN DATE': 'givenDate',
  'NEW TOTAL': 'newTotal',
  PREMIUM: 'newTotal',
  MONTH: 'month',
  REMARKS: 'remarks',
  STATUS: 'remarks',
};

/** exceljs cell value -> string | number | Date | null; formulas give { formula } */
function cellValue(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object') {
    if (value.formula || value.sharedFormula) return { formula: value.formula || value.sharedFormula, result: value.result };
    if (Array.isArray(value.richText)) return value.richText.map((t) => t.text).join('');
    if (value.text !== undefined) return value.text;
    if (value.error) return null;
    if (value.result !== undefined) return value.result;
    return String(value);
  }
  return value;
}

function isBlank(v) {
  return v === null || v === undefined || (typeof v === 'string' && v.trim() === '');
}

function findHeaderRow(sheet) {
  for (let r = 1; r <= Math.min(5, sheet.rowCount); r += 1) {
    const row = sheet.getRow(r);
    let known = 0;
    row.eachCell((cell) => {
      if (HEADER_MAP[upperKey(cellValue(cell.value))]) known += 1;
    });
    if (known >= 4) return r;
  }
  return null;
}

/** Decide what each column holds. Returns [{ col, field }]. */
function mapColumns(sheet, headerRow) {
  const header = sheet.getRow(headerRow);
  const columns = [];
  const width = Math.max(header.cellCount, sheet.columnCount);
  for (let c = 1; c <= width; c += 1) {
    const name = upperKey(cellValue(header.getCell(c).value));
    let field = HEADER_MAP[name];
    if (!field) {
      // Look at the first 40 values to classify an unnamed column
      let formulas = 0;
      let phones = 0;
      let filled = 0;
      for (let r = headerRow + 1; r <= Math.min(sheet.rowCount, headerRow + 40); r += 1) {
        const v = cellValue(sheet.getRow(r).getCell(c).value);
        if (isBlank(v)) continue;
        filled += 1;
        if (typeof v === 'object' && v && v.formula) formulas += 1;
        else if (String(v).replace(/\D/g, '').length >= 9) phones += 1;
      }
      if (!filled || formulas / filled > 0.5) field = null;
      else if (phones / filled > 0.6) field = 'phone';
      else field = 'remarks';
    }
    // A second "Vehicle" column that holds the same plate is ignored by the record builder
    if (field) columns.push({ col: c, field, header: name || '(unnamed)' });
  }
  return columns;
}

function readRecord(row, columns) {
  const rec = { phones: [], vehicles: [], remarks: [] };
  let filled = 0;
  for (const { col, field } of columns) {
    let v = cellValue(row.getCell(col).value);
    if (v && typeof v === 'object' && !(v instanceof Date)) v = null; // formulas
    if (isBlank(v)) continue;
    filled += 1;
    if (field === 'phone') rec.phones.push(v);
    else if (field === 'vehicle') rec.vehicles.push(v);
    else if (field === 'remarks') rec.remarks.push(clean(v));
    else rec[field] = typeof v === 'string' ? clean(v) : v;
  }
  return filled ? rec : null;
}

/** Workbook buffer -> { sheets: [{ name, headerRow, columns, records: [{ row, ...fields }] }] } */
async function readWorkbook(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheets = [];
  workbook.eachSheet((sheet) => {
    const headerRow = findHeaderRow(sheet);
    if (!headerRow) {
      sheets.push({ name: sheet.name, headerRow: null, columns: [], records: [], skipped: 'No recognisable header row' });
      return;
    }
    const columns = mapColumns(sheet, headerRow);
    const records = [];
    for (let r = headerRow + 1; r <= sheet.rowCount; r += 1) {
      const rec = readRecord(sheet.getRow(r), columns);
      if (rec) records.push({ row: r, ...rec });
    }
    sheets.push({ name: sheet.name, headerRow, columns, records });
  });
  return { sheets };
}

module.exports = { readWorkbook, cellValue, HEADER_MAP };
