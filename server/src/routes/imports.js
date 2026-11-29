const express = require('express');
const multer = require('multer');
const config = require('../config');
const ImportBatch = require('../models/ImportBatch');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');
const { previewImport, commitImport } = require('../services/importer');
const { HttpError, assertId } = require('../utils/http');

const router = express.Router();

// Files are held in memory only for the length of the request and never written to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.uploadLimitBytes, files: 1 },
  fileFilter: (req, file, cb) => {
    const ok = /\.xlsx$/i.test(file.originalname);
    cb(ok ? null : new HttpError(400, 'Upload an .xlsx file'), ok);
  },
});

router.use(requireRole('owner', 'manager'));

function needFile(req) {
  if (!req.file) throw new HttpError(400, 'Attach the workbook as "file"');
}

async function safely(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err.status) throw err;
    if (/zip|central directory|corrupt|end of data/i.test(err.message)) throw new HttpError(400, 'This file could not be read as an Excel workbook');
    throw err;
  }
}

router.post('/preview', upload.single('file'), async (req, res) => {
  needFile(req);
  const result = await safely(() => previewImport(req.file.buffer));
  res.json({ fileName: req.file.originalname, ...result, issues: result.issues.slice(0, 500), issueCount: result.issues.length });
});

router.post('/', upload.single('file'), async (req, res) => {
  needFile(req);
  const result = await safely(() => commitImport(req.file.buffer, { user: req.user, fileName: req.file.originalname }));
  await audit(req, 'import', 'ImportBatch', result.batchId, `Imported ${req.file.originalname}: ${result.summary.policies} policies`);
  res.status(201).json({ batchId: result.batchId, summary: result.summary, issueCount: result.issues.length });
});

router.get('/', async (req, res) => {
  const batches = await ImportBatch.find().select('-issues').sort({ createdAt: -1 }).limit(50);
  res.json({ batches });
});

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const batch = await ImportBatch.findById(req.params.id);
  if (!batch) throw new HttpError(404, 'Import not found');
  res.json({ batch });
});

/** Error report as CSV, generated on request from the stored issues (sheet, row, field, problem). */
router.get('/:id/issues.csv', async (req, res) => {
  assertId(req.params.id);
  const batch = await ImportBatch.findById(req.params.id);
  if (!batch) throw new HttpError(404, 'Import not found');
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['level,sheet,row,field,message', ...batch.issues.map((i) => [i.level, i.sheet, i.row, i.field, i.message].map(esc).join(','))];
  res.type('text/csv').attachment(`import-issues-${batch._id}.csv`).send(lines.join('\n'));
});

module.exports = router;
