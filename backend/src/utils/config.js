const prisma = require('../prisma');

// Config is a singleton row (id=1). Falls back to env default, then 5 days,
// and self-heals by creating the row on first read if missing.
async function getOverdueThresholdDays() {
  const config = await prisma.config.findUnique({ where: { id: 1 } });
  if (config) return config.overdueThresholdDays;

  const fallback = Number(process.env.OVERDUE_THRESHOLD_DAYS) || 5;
  await prisma.config.create({ data: { id: 1, overdueThresholdDays: fallback } });
  return fallback;
}

async function setOverdueThresholdDays(days) {
  return prisma.config.upsert({
    where: { id: 1 },
    update: { overdueThresholdDays: days },
    create: { id: 1, overdueThresholdDays: days },
  });
}

module.exports = { getOverdueThresholdDays, setOverdueThresholdDays };
