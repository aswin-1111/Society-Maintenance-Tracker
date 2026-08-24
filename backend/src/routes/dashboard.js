const express = require('express');
const prisma = require('../prisma');
const { authenticate, requireRole } = require('../middleware/auth');
const { getOverdueThresholdDays } = require('../utils/config');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/', async (req, res) => {
  const [byStatusRaw, byCategoryRaw, total, openAndInProgress, thresholdDays] = await Promise.all([
    prisma.complaint.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.complaint.groupBy({ by: ['category'], _count: { _all: true } }),
    prisma.complaint.count(),
    prisma.complaint.findMany({
      where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
      select: { id: true, createdAt: true },
    }),
    getOverdueThresholdDays(),
  ]);

  const byStatus = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 };
  for (const row of byStatusRaw) byStatus[row.status] = row._count._all;

  const byCategory = {};
  for (const row of byCategoryRaw) byCategory[row.category] = row._count._all;

  const now = Date.now();
  const overdueCount = openAndInProgress.filter((c) => {
    const daysOpen = Math.floor((now - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24));
    return daysOpen >= thresholdDays;
  }).length;

  res.json({ total, byStatus, byCategory, overdueCount, overdueThresholdDays: thresholdDays });
});

module.exports = router;
