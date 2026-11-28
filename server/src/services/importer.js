/**
 * Excel import (Gantt 3.1, 3.2 / backlog B01-B03): multi-sheet, header-based,
 * with a preview and an error report. The master sheet and the department
 * sheets repeat many rows; rows that describe the same policy are merged.
 * Nothing is dropped silently: every problem becomes an issue with sheet + row.
 */
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const Family = require('../models/Family');
const Customer = require('../models/Customer');
const Insurer = require('../models/Insurer');
const Product = require('../models/Product');
const Policy = require('../models/Policy');
const Renewal = require('../models/Renewal');
const User = require('../models/User');
const ImportBatch = require('../models/ImportBatch');
const { readWorkbook } = require('./excel');
const { buildInsurerMatcher, buildProductMatcher } = require('./matching');
const { parsePhones } = require('../utils/phone');
const { parseDateCell, startOfMonth, nextRenewalDue, today } = require('../utils/dates');
const { splitTitle, looksLikeBusiness, upperKey, titleCase, clean } = require('../utils/text');
const { jaroWinkler } = require('../utils/similarity');

const SHEET_LINES = { MOTOR: 'MOTOR', HEALTH: 'HEALTH', PA: 'LIFE_PA', SME: 'SME', LIFE: 'LIFE_PA', HOME: 'HOME' };
const MAX_ISSUES = 3000;

function hash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 16);
}

/** Read the remarks words staff typed (DONE, D, OLD ENTRY, DOUBLE ENTRY, CANCEL...). */
function classifyRemarks(remarks) {
  const out = { done: false, cancelled: false, oldEntry: false, doubleEntry: false, pending: false, notes: [] };
  for (const raw of remarks) {
    const r = upperKey(raw);
    if (!r) continue;
    if (/^(DONE|D|DOME)$/.test(r) || /\bDONE\b/.test(r)) out.done = true;
    if (/CANCEL/.test(r)) out.cancelled = true;
    if (/OLD ENTRY/.test(r)) out.oldEntry = true;
    if (/DOUB(L)?E|DOUBT|SAME ENTRY/.test(r)) out.doubleEntry = true;
    if (/PENDING/.test(r)) out.pending = true;
    if (!/^(DONE|D|DOME)$/.test(r)) out.notes.push(clean(raw));
  }
  return out;
}

function cleanPlate(values) {
  for (const v of values) {
    const plate = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (plate.length >= 4 && plate.length <= 8 && /\d/.test(plate) && /[A-Z]/.test(plate)) return plate;
  }
  return '';
}

function buildStaffMatcher(users) {
  const keys = [];
  for (const u of users) {
    for (const a of [...(u.registerAliases || []), upperKey(u.name.split(' ')[0])]) keys.push({ key: upperKey(a), user: u });
  }
  const cache = new Map();
  return (raw) => {
    const name = upperKey(raw);
    if (!name) return null;
    if (cache.has(name)) return cache.get(name);
    let best = { user: null, score: 0 };
    for (const k of keys) {
      const score = jaroWinkler(name, k.key);
      if (score > best.score) best = { user: k.user, score };
    }
    const user = best.score >= 0.9 ? best.user : null;
    cache.set(name, user);
    return user;
  };
}

/**
 * Turn raw sheet records into cleaned, merged policy rows.
 * `refs` = { insurers, products, users }.
 */
function analyse(workbook, refs) {
  const matchInsurer = buildInsurerMatcher(refs.insurers);
  const matchProduct = buildProductMatcher(refs.products);
  const matchStaff = buildStaffMatcher(refs.users || []);
  const issues = [];
  const issue = (sheet, row, field, message, level = 'warning') => {
    if (issues.length < MAX_ISSUES) issues.push({ sheet, row, field, message, level });
  };

  const merged = new Map();
  const counts = { rowsRead: 0, rowsSkipped: 0, duplicateRowsMerged: 0, insurer: { exact: 0, fuzzy: 0, unmapped: 0, blank: 0 }, product: { mapped: 0, unmapped: 0 }, phones: { valid: 0, invalid: 0, fixed: 0 }, textDates: 0 };
  const unmappedInsurers = new Map();
  const unmappedProducts = new Map();
  const sheetsSummary = [];

  // Earliest real renewal month in the file: a month typed as a word ("APRIL")
  // with no other date gets the first year that keeps it inside the register period
  let firstMonth = null;
  for (const sh of workbook.sheets) {
    for (const rec of sh.records) {
      const m = rec.month instanceof Date ? rec.month : null;
      if (m && (!firstMonth || m < firstMonth)) firstMonth = m;
    }
  }
  const yearFor = (monthIndex) => {
    if (!firstMonth) return new Date().getUTCFullYear();
    return monthIndex >= firstMonth.getUTCMonth() ? firstMonth.getUTCFullYear() : firstMonth.getUTCFullYear() + 1;
  };

  // Biggest sheet first: the master register wins, department sheets add to it
  const sheets = [...workbook.sheets].sort((a, b) => b.records.length - a.records.length);
  for (const sheet of sheets) {
    sheetsSummary.push({ name: sheet.name, rows: sheet.records.length, headerRow: sheet.headerRow, columns: sheet.columns.map((c) => `${c.header} → ${c.field}`), skipped: sheet.skipped });
    const sheetLine = SHEET_LINES[upperKey(sheet.name)];
    for (const rec of sheet.records) {
      counts.rowsRead += 1;
      const at = (field, message, level) => issue(sheet.name, rec.row, field, message, level);
      const holder = splitTitle(rec.holder);
      if (!holder.key) {
        counts.rowsSkipped += 1;
        at('Holder', 'No policy holder name: row not imported', 'error');
        continue;
      }
      const flags = [];

      // Group / family
      let groupCode = upperKey(rec.groupCode).replace(/\s/g, '');
      if (!groupCode) {
        groupCode = `NG-${hash(holder.key).slice(0, 6).toUpperCase()}`;
        flags.push('No group code');
        at('GROUP CODE', `No group code: placed in its own family ${groupCode}`);
      }

      // Dates (GIVEN DATE and MONTH); a date typed in GIVEN TO is moved
      let givenTo = rec.givenTo;
      let givenDateRaw = rec.givenDate;
      const givenToAsDate = typeof givenTo === 'string' || givenTo instanceof Date ? parseDateCell(givenTo) : null;
      if (givenToAsDate && !givenDateRaw) {
        givenDateRaw = givenTo;
        givenTo = null;
        flags.push('Date in wrong column');
        at('GIVEN TO', 'A date was typed in GIVEN TO: moved to GIVEN DATE');
      }
      const given = parseDateCell(givenDateRaw);
      if (givenDateRaw && !given) at('GIVEN DATE', `Not a date: "${givenDateRaw}"`);
      if (given && given.fromText) counts.textDates += 1;
      if (given && given.swapped) at('GIVEN DATE', `Month-first date "${givenDateRaw}" read as ${given.date.toISOString().slice(0, 10)}`, 'info');
      let month = parseDateCell(rec.month, { fallbackYear: 2000 });
      if (month && month.monthOnly) month = parseDateCell(rec.month, { fallbackYear: yearFor(month.date.getUTCMonth()) });
      if (rec.month && !month) at('MONTH', `Not a month: "${rec.month}"`);
      if (month && month.monthOnly) {
        flags.push('Month typed as text');
        at('MONTH', `Month typed as text ("${rec.month}"): read as ${month.date.toISOString().slice(0, 7)}`, 'info');
      }
      if (!month) {
        flags.push('No renewal month');
        at('MONTH', 'No renewal month: no renewal created');
      }
      const lastRenewalMonth = month ? startOfMonth(month.date) : null;

      // Premium
      let premium;
      if (typeof rec.newTotal === 'number') premium = Math.round(rec.newTotal * 100) / 100;
      else if (rec.newTotal !== undefined) {
        const n = Number(String(rec.newTotal).replace(/[$,\s]/g, ''));
        if (Number.isFinite(n) && String(rec.newTotal).match(/\d/)) premium = n;
        else {
          flags.push('Text in premium column');
          at('NEW TOTAL', `Text instead of an amount: "${rec.newTotal}"`);
        }
      }

      // Insurer and product
      const ins = matchInsurer(rec.company);
      counts.insurer[ins.method] += 1;
      if (ins.method === 'unmapped') {
        const key = upperKey(rec.company);
        const u = unmappedInsurers.get(key) || { raw: rec.company, count: 0, suggestion: ins.suggestion ? ins.suggestion.name : null };
        u.count += 1;
        unmappedInsurers.set(key, u);
        flags.push('Unknown insurer');
      }
      if (ins.method === 'blank') flags.push('No insurer');
      const prod = matchProduct(rec.dept, sheetLine);
      if (prod.product) counts.product.mapped += 1;
      else {
        counts.product.unmapped += 1;
        const key = upperKey(rec.dept) || '(blank)';
        unmappedProducts.set(key, (unmappedProducts.get(key) || 0) + 1);
        flags.push('Unknown product');
      }

      // Phones
      const phones = parsePhones(...rec.phones);
      for (const p of phones) {
        if (p.valid) counts.phones.valid += 1;
        else counts.phones.invalid += 1;
        if (p.note === 'Leading 0 added') counts.phones.fixed += 1;
      }
      if (phones.length && !phones.some((p) => p.valid)) at('Phone', `No valid Australian number in "${rec.phones.join(' | ')}"`);

      const remarks = classifyRemarks(rec.remarks);
      if (remarks.doubleEntry) flags.push('Possible double entry');
      if (remarks.oldEntry) flags.push('Old entry');

      const vehicle = cleanPlate(rec.vehicles);
      const productKey = prod.product ? prod.product.code : upperKey(rec.dept);
      const importKey = hash([groupCode, holder.key, productKey, lastRenewalMonth ? lastRenewalMonth.toISOString().slice(0, 7) : '', vehicle].join('|'));

      const staff = matchStaff(givenTo);
      const row = {
        importKey,
        sheet: sheet.name,
        row: rec.row,
        groupCode,
        holder,
        isBusiness: looksLikeBusiness(holder.name),
        phones,
        referrer: rec.referrer ? clean(rec.referrer) : '',
        agency: rec.agency ? titleCase(rec.agency) : '',
        productRaw: rec.dept ? clean(rec.dept) : '',
        product: prod.product,
        line: prod.product ? prod.product.line : sheetLine,
        tier: prod.tier,
        insurerRaw: rec.company ? clean(rec.company) : '',
        insurer: ins.insurer,
        insurerMatch: ins.method,
        vehicle,
        premium,
        lastRenewalMonth,
        givenTo: givenTo ? titleCase(givenTo) : '',
        assignedTo: staff,
        assignedDate: given ? given.date : null,
        remarks,
        flags,
      };

      const existing = merged.get(importKey);
      if (existing) {
        counts.duplicateRowsMerged += 1;
        // Fill gaps from the department sheet and keep its status words
        for (const k of ['premium', 'vehicle', 'givenTo', 'assignedTo', 'assignedDate', 'referrer']) if (!existing[k] && row[k]) existing[k] = row[k];
        existing.remarks.done = existing.remarks.done || remarks.done;
        existing.remarks.cancelled = existing.remarks.cancelled || remarks.cancelled;
        existing.remarks.oldEntry = existing.remarks.oldEntry || remarks.oldEntry;
        existing.remarks.doubleEntry = existing.remarks.doubleEntry || remarks.doubleEntry;
        existing.remarks.notes = [...new Set([...existing.remarks.notes, ...remarks.notes])];
        existing.flags = [...new Set([...existing.flags, ...flags])];
        const seen = new Set(existing.phones.map((p) => p.e164 || p.raw));
        for (const p of phones) if (!seen.has(p.e164 || p.raw)) existing.phones.push(p);
      } else {
        merged.set(importKey, row);
      }
    }
  }

  const rows = [...merged.values()];
  const families = new Set(rows.map((r) => r.groupCode));
  const customers = new Set(rows.map((r) => `${r.groupCode}|${r.holder.key}`));
  const summary = {
    sheets: sheetsSummary,
    ...counts,
    policies: rows.length,
    families: families.size,
    customers: customers.size,
    flaggedPolicies: rows.filter((r) => r.flags.length).length,
    unmappedInsurers: [...unmappedInsurers.values()].sort((a, b) => b.count - a.count),
    unmappedProducts: [...unmappedProducts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    issues: { errors: issues.filter((i) => i.level === 'error').length, warnings: issues.filter((i) => i.level === 'warning').length, info: issues.filter((i) => i.level === 'info').length },
  };
  return { rows, issues, summary };
}

async function loadRefs() {
  const [insurers, products, users] = await Promise.all([Insurer.find({ active: true }).lean(), Product.find({ active: true }).lean(), User.find({}).lean()]);
  return { insurers, products, users };
}

/** Parse only: what would be imported, and what is wrong with it. */
async function previewImport(buffer) {
  const workbook = await readWorkbook(buffer);
  const { rows, issues, summary } = analyse(workbook, await loadRefs());
  const sample = rows.slice(0, 15).map((r) => ({
    sheet: r.sheet,
    row: r.row,
    family: r.groupCode,
    holder: r.holder.name,
    product: r.product ? r.product.name : r.productRaw,
    insurer: r.insurer ? r.insurer.name : r.insurerRaw,
    insurerMatch: r.insurerMatch,
    premium: r.premium,
    month: r.lastRenewalMonth,
    phones: r.phones.map((p) => (p.valid ? p.e164 : `${p.raw} (invalid)`)),
    assignedTo: r.assignedTo ? r.assignedTo.name : r.givenTo,
    flags: r.flags,
  }));
  return { summary, issues, sample };
}

/** Write the cleaned rows to the database. Re-importing the same file updates, it does not duplicate. */
async function commitImport(buffer, { user, fileName = 'upload.xlsx', now = today() } = {}) {
  const workbook = await readWorkbook(buffer);
  const { rows, issues, summary } = analyse(workbook, await loadRefs());
  const batch = await ImportBatch.create({ fileName, uploadedBy: user && user._id, uploadedByName: user && user.name, summary, issues });

  // 1. Families
  const codes = [...new Set(rows.map((r) => r.groupCode))];
  await Family.bulkWrite(codes.map((code) => ({ updateOne: { filter: { code }, update: { $setOnInsert: { code } }, upsert: true } })), { ordered: false });
  const familyIds = new Map((await Family.find({ code: { $in: codes } }).select('code').lean()).map((f) => [f.code, f._id]));

  // 2. Customers (one per family + cleaned name)
  const byCustomer = new Map();
  for (const r of rows) {
    const key = `${r.groupCode}|${r.holder.key}`;
    const c = byCustomer.get(key) || { family: familyIds.get(r.groupCode), nameKey: r.holder.key, fullName: r.holder.name, title: r.holder.title, isBusiness: r.isBusiness, phones: new Map(), referrerCode: r.referrer, agency: r.agency, flags: new Set() };
    for (const p of r.phones) c.phones.set(p.e164 || `raw:${p.raw}`, p);
    if (!c.title && r.holder.title) c.title = r.holder.title;
    if (!c.referrerCode && r.referrer) c.referrerCode = r.referrer;
    byCustomer.set(key, c);
  }
  const existingCustomers = await Customer.find({ family: { $in: [...familyIds.values()] } }).select('family nameKey phones flags').lean();
  const existingByKey = new Map(existingCustomers.map((c) => [`${c.family}|${c.nameKey}`, c]));
  const customerOps = [];
  for (const c of byCustomer.values()) {
    const phones = [...c.phones.values()];
    const flags = phones.some((p) => p.valid) ? [] : ['Check phone'];
    const found = existingByKey.get(`${c.family}|${c.nameKey}`);
    if (found) {
      const have = new Set((found.phones || []).map((p) => p.e164 || `raw:${p.raw}`));
      const add = phones.filter((p) => !have.has(p.e164 || `raw:${p.raw}`));
      customerOps.push({ updateOne: { filter: { _id: found._id }, update: { $push: { phones: { $each: add } }, $addToSet: { flags: { $each: flags } } } } });
    } else {
      customerOps.push({ insertOne: { document: { family: c.family, nameKey: c.nameKey, fullName: c.fullName, title: c.title, isBusiness: c.isBusiness, phones, referrerCode: c.referrerCode, agency: c.agency, flags } } });
    }
  }
  if (customerOps.length) await Customer.bulkWrite(customerOps, { ordered: false });
  const customers = await Customer.find({ family: { $in: [...familyIds.values()] } }).select('family nameKey').lean();
  const customerIds = new Map(customers.map((c) => [`${c.family}|${c.nameKey}`, c._id]));

  // 3. Policies (upsert by importKey)
  const policyOps = rows.map((r) => {
    const family = familyIds.get(r.groupCode);
    let status = 'active';
    if (r.remarks.cancelled) status = 'cancelled';
    else if (r.remarks.oldEntry) status = 'superseded';
    return {
      updateOne: {
        filter: { importKey: r.importKey },
        update: {
          $set: {
            customer: customerIds.get(`${family}|${r.holder.key}`),
            family,
            product: r.product ? r.product._id : undefined,
            productRaw: r.productRaw,
            line: r.line,
            tier: r.tier,
            insurer: r.insurer ? r.insurer._id : undefined,
            insurerRaw: r.insurerRaw,
            insurerMatch: r.insurerMatch,
            vehicle: r.vehicle || undefined,
            premium: r.premium,
            lastRenewalMonth: r.lastRenewalMonth,
            status,
            remarks: r.remarks.notes,
            flags: r.flags,
            source: { batch: batch._id, sheet: r.sheet, row: r.row },
          },
        },
        upsert: true,
      },
    };
  });
  if (policyOps.length) await Policy.bulkWrite(policyOps, { ordered: false });
  const policies = await Policy.find({ importKey: { $in: rows.map((r) => r.importKey) } }).select('importKey').lean();
  const policyIds = new Map(policies.map((p) => [p.importKey, p._id]));

  // 4. Next renewal for each active policy, unless one is already open (staff work is kept)
  const open = new Set((await Renewal.find({ policy: { $in: [...policyIds.values()] }, status: { $in: Renewal.OPEN_STATUSES } }).select('policy').lean()).map((r) => String(r.policy)));
  const renewalDocs = [];
  for (const r of rows) {
    const policy = policyIds.get(r.importKey);
    if (!r.lastRenewalMonth || r.remarks.cancelled || r.remarks.oldEntry || open.has(String(policy))) continue;
    const family = familyIds.get(r.groupCode);
    const flags = [];
    if (!r.premium && !r.givenTo) flags.push('Not actioned last cycle');
    renewalDocs.push({
      policy,
      customer: customerIds.get(`${family}|${r.holder.key}`),
      family,
      dueDate: nextRenewalDue(r.lastRenewalMonth, now),
      status: 'upcoming',
      assignedTo: r.assignedTo ? r.assignedTo._id : undefined,
      assignedToName: r.assignedTo ? r.assignedTo.name : r.givenTo || undefined,
      assignedDate: r.assignedDate || undefined,
      premium: r.premium,
      previousPremium: r.premium,
      flags,
      history: [{ action: 'imported', byName: user ? user.name : 'import', note: `From ${r.sheet} row ${r.row}${r.remarks.done ? ' (last renewal marked DONE)' : ''}` }],
    });
  }
  if (renewalDocs.length) await Renewal.insertMany(renewalDocs, { ordered: false });

  summary.created = { renewals: renewalDocs.length };
  batch.summary = summary;
  batch.markModified('summary');
  await batch.save();
  return { batchId: batch._id, summary, issues };
}

async function importWorkbookFromFile(filePath, opts) {
  const buffer = await fs.readFile(path.resolve(filePath));
  return commitImport(buffer, { fileName: path.basename(filePath), ...opts });
}

module.exports = { analyse, previewImport, commitImport, importWorkbookFromFile, classifyRemarks, loadRefs };
