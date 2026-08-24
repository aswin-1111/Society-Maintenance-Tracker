const express = require('express');
const prisma = require('../prisma');
const { authenticate, requireRole } = require('../middleware/auth');
const { upload } = require('../utils/upload');
const { getOverdueThresholdDays } = require('../utils/config');
const { sendMail, complaintStatusChangedEmail } = require('../utils/mailer');

const router = express.Router();

const CATEGORIES = ['PLUMBING', 'ELECTRICAL', 'CLEANING', 'SECURITY', 'PARKING', 'LIFT', 'NOISE', 'OTHER'];
const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
const PRIORITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 };

function decorate(complaint, thresholdDays) {
  const ageMs = Date.now() - new Date(complaint.createdAt).getTime();
  const daysOpen = Math.floor(ageMs / (1000 * 60 * 60 * 24));
  const isOverdue = complaint.status !== 'RESOLVED' && daysOpen >= thresholdDays;
  return { ...complaint, daysOpen, isOverdue, overdueThresholdDays: thresholdDays };
}

router.use(authenticate);

// Resident: create a complaint, optionally with one photo.
router.post('/', requireRole('RESIDENT'), upload.single('photo'), async (req, res) => {
  const { category, description } = req.body;

  if (!category || !CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
  }
  if (!description || !description.trim()) {
    return res.status(400).json({ error: 'description is required' });
  }

  const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

  const complaint = await prisma.complaint.create({
    data: {
      category,
      description: description.trim(),
      photoUrl,
      residentId: req.user.id,
      history: {
        create: {
          status: 'OPEN',
          note: 'Complaint raised',
          actorId: req.user.id,
        },
      },
    },
    include: { history: { orderBy: { timestamp: 'asc' } } },
  });

  const thresholdDays = await getOverdueThresholdDays();
  res.status(201).json(decorate(complaint, thresholdDays));
});

// Resident: list my complaints with full history.
router.get('/mine', requireRole('RESIDENT'), async (req, res) => {
  const complaints = await prisma.complaint.findMany({
    where: { residentId: req.user.id },
    include: { history: { orderBy: { timestamp: 'asc' }, include: { actor: { select: { name: true, role: true } } } } },
    orderBy: { createdAt: 'desc' },
  });

  const thresholdDays = await getOverdueThresholdDays();
  res.json(complaints.map((c) => decorate(c, thresholdDays)));
});

// Admin: list all complaints, with filters. Overdue-first, then by priority.
router.get('/', requireRole('ADMIN'), async (req, res) => {
  const { category, status, dateFrom, dateTo } = req.query;

  const where = {};
  if (category) {
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
    }
    where.category = category;
  }
  if (status) {
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
    }
    where.status = status;
  }
  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = new Date(dateFrom);
    if (dateTo) where.createdAt.lte = new Date(dateTo);
  }

  const complaints = await prisma.complaint.findMany({
    where,
    include: {
      resident: { select: { id: true, name: true, email: true, flatNumber: true } },
      history: { orderBy: { timestamp: 'asc' }, include: { actor: { select: { name: true, role: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const thresholdDays = await getOverdueThresholdDays();
  const decorated = complaints.map((c) => decorate(c, thresholdDays));

  // Overdue complaints surface at the top; within each bucket, sort by
  // priority (High first) then most recently created.
  decorated.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    const priorityDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (priorityDiff !== 0) return priorityDiff;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  res.json(decorated);
});

// Get a single complaint (owner resident or admin).
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const complaint = await prisma.complaint.findUnique({
    where: { id },
    include: {
      resident: { select: { id: true, name: true, email: true, flatNumber: true } },
      history: { orderBy: { timestamp: 'asc' }, include: { actor: { select: { name: true, role: true } } } },
    },
  });

  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (req.user.role !== 'ADMIN' && complaint.residentId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const thresholdDays = await getOverdueThresholdDays();
  res.json(decorate(complaint, thresholdDays));
});

// Admin: update status. Records history entry; emails resident; closes
// (sets resolvedAt) when marked RESOLVED.
router.patch('/:id/status', requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, note } = req.body;

  if (!status || !STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
  }

  const existing = await prisma.complaint.findUnique({ where: { id }, include: { resident: true } });
  if (!existing) return res.status(404).json({ error: 'Complaint not found' });
  if (existing.status === 'RESOLVED') {
    return res.status(400).json({ error: 'Complaint is already resolved and closed' });
  }

  const complaint = await prisma.complaint.update({
    where: { id },
    data: {
      status,
      resolvedAt: status === 'RESOLVED' ? new Date() : null,
      history: {
        create: { status, note: note || null, actorId: req.user.id },
      },
    },
    include: {
      resident: true,
      history: { orderBy: { timestamp: 'asc' }, include: { actor: { select: { name: true, role: true } } } },
    },
  });

  const { subject, text, html } = complaintStatusChangedEmail({
    residentName: complaint.resident.name,
    complaintId: complaint.id,
    category: complaint.category,
    status: complaint.status,
    note,
  });
  sendMail({ to: complaint.resident.email, subject, text, html });

  const thresholdDays = await getOverdueThresholdDays();
  res.json(decorate(complaint, thresholdDays));
});

// Admin: set priority.
router.patch('/:id/priority', requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const { priority } = req.body;

  if (!priority || !PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of: ${PRIORITIES.join(', ')}` });
  }

  const existing = await prisma.complaint.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Complaint not found' });

  const complaint = await prisma.complaint.update({
    where: { id },
    data: { priority },
    include: {
      resident: { select: { id: true, name: true, email: true, flatNumber: true } },
      history: { orderBy: { timestamp: 'asc' }, include: { actor: { select: { name: true, role: true } } } },
    },
  });

  const thresholdDays = await getOverdueThresholdDays();
  res.json(decorate(complaint, thresholdDays));
});

module.exports = router;
