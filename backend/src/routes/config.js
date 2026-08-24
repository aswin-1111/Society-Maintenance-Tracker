const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { getOverdueThresholdDays, setOverdueThresholdDays } = require('../utils/config');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/overdue-threshold', async (req, res) => {
  const overdueThresholdDays = await getOverdueThresholdDays();
  res.json({ overdueThresholdDays });
});

router.put('/overdue-threshold', async (req, res) => {
  const { days } = req.body;
  const parsed = Number(days);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return res.status(400).json({ error: 'days must be a positive integer' });
  }
  const config = await setOverdueThresholdDays(parsed);
  res.json({ overdueThresholdDays: config.overdueThresholdDays });
});

module.exports = router;
