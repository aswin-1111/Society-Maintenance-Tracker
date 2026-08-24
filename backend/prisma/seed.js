require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@society.local' },
    update: {},
    create: {
      name: 'Society Admin',
      email: 'admin@society.local',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const residentPasswordHash = await bcrypt.hash('resident123', 10);
  const resident = await prisma.user.upsert({
    where: { email: 'resident@society.local' },
    update: {},
    create: {
      name: 'Asha Kumar',
      email: 'resident@society.local',
      passwordHash: residentPasswordHash,
      role: 'RESIDENT',
      flatNumber: 'B-204',
    },
  });

  await prisma.config.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, overdueThresholdDays: Number(process.env.OVERDUE_THRESHOLD_DAYS) || 5 },
  });

  const existingComplaints = await prisma.complaint.count();
  if (existingComplaints === 0) {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);

    await prisma.complaint.create({
      data: {
        category: 'PLUMBING',
        description: 'Kitchen tap has been leaking continuously for a week.',
        residentId: resident.id,
        priority: 'HIGH',
        createdAt: eightDaysAgo,
        updatedAt: eightDaysAgo,
        history: {
          create: { status: 'OPEN', note: 'Complaint raised', actorId: resident.id, timestamp: eightDaysAgo },
        },
      },
    });

    await prisma.complaint.create({
      data: {
        category: 'LIFT',
        description: 'Lift in Block B makes a loud grinding noise on the 3rd floor.',
        residentId: resident.id,
        priority: 'MEDIUM',
        status: 'IN_PROGRESS',
        history: {
          create: [
            { status: 'OPEN', note: 'Complaint raised', actorId: resident.id },
            { status: 'IN_PROGRESS', note: 'Technician scheduled for inspection', actorId: admin.id },
          ],
        },
      },
    });

    await prisma.notice.create({
      data: {
        title: 'Water Supply Maintenance',
        content: 'Water supply will be interrupted on Saturday 9am-1pm for tank cleaning.',
        important: true,
        authorId: admin.id,
      },
    });

    await prisma.notice.create({
      data: {
        title: 'Diwali Celebration Committee',
        content: 'Residents interested in organizing the Diwali event, please contact the office.',
        important: false,
        authorId: admin.id,
      },
    });
  }

  console.log('Seed complete.');
  console.log('  Admin login:    admin@society.local / admin123');
  console.log('  Resident login: resident@society.local / resident123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
