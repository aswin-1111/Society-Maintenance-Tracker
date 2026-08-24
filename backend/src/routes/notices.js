const express = require('express');
const prisma = require('../prisma');
const { authenticate, requireRole } = require('../middleware/auth');
const { sendMail, importantNoticeEmail } = require('../utils/mailer');

const router = express.Router();

router.use(authenticate);

// Any authenticated user (resident or admin) can view the notice board.
// Important notices are pinned to the top, then newest first.
router.get('/', async (req, res) => {
  const notices = await prisma.notice.findMany({
    include: { author: { select: { name: true, role: true } } },
    orderBy: [{ important: 'desc' }, { createdAt: 'desc' }],
  });
  res.json(notices);
});

// Admin: post a notice. If marked important, emails every resident.
router.post('/', requireRole('ADMIN'), async (req, res) => {
  const { title, content, important } = req.body;

  if (!title || !title.trim()) return res.status(400).json({ error: 'title is required' });
  if (!content || !content.trim()) return res.status(400).json({ error: 'content is required' });

  const notice = await prisma.notice.create({
    data: {
      title: title.trim(),
      content: content.trim(),
      important: Boolean(important),
      authorId: req.user.id,
    },
    include: { author: { select: { name: true, role: true } } },
  });

  if (notice.important) {
    const residents = await prisma.user.findMany({ where: { role: 'RESIDENT' }, select: { name: true, email: true } });
    for (const resident of residents) {
      const { subject, text, html } = importantNoticeEmail({
        residentName: resident.name,
        title: notice.title,
        content: notice.content,
      });
      sendMail({ to: resident.email, subject, text, html });
    }
  }

  res.status(201).json(notice);
});

module.exports = router;
