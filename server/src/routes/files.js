const express = require('express');
const StoredFile = require('../models/StoredFile');
const { HttpError, assertId } = require('../utils/http');

/** Download an uploaded document (logged-in staff only). */
const router = express.Router();

router.get('/:id', async (req, res) => {
  assertId(req.params.id);
  const file = await StoredFile.findById(req.params.id);
  if (!file) throw new HttpError(404, 'File not found');
  res.set('Content-Type', file.mimeType);
  res.set('Content-Disposition', `inline; filename="${encodeURIComponent(file.name)}"`);
  res.set('X-Content-Type-Options', 'nosniff');
  res.send(file.data);
});

module.exports = router;
