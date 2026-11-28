const express = require('express');
const { getDashboard } = require('../services/dashboard');
const { HttpError, assertId } = require('../utils/http');

const router = express.Router();

router.get('/', async (req, res) => {
  const { month, insurer, staff } = req.query;
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new HttpError(400, 'month must look like 2026-12');
  if (insurer) assertId(insurer, 'insurer');
  if (staff) assertId(staff, 'staff');
  res.json(await getDashboard({ month, insurer, staff }));
});

module.exports = router;
