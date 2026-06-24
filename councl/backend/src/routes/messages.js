const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');
const { getIo } = require('../socket');

const prisma = new PrismaClient();

// GET /api/messages/:matchId
router.get('/:matchId', requireAuth, async (req, res, next) => {
  try {
    const match = await prisma.match.findFirst({
      where: {
        id: req.params.matchId,
        OR: [{ user1Id: req.user.id }, { user2Id: req.user.id }],
      },
    });
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const cursor = req.query.before ? { id: req.query.before } : undefined;
    const messages = await prisma.message.findMany({
      where: { matchId: match.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      ...(cursor ? { cursor, skip: 1 } : {}),
    });

    // Mark messages as read
    await prisma.message.updateMany({
      where: { matchId: match.id, senderId: { not: req.user.id }, read: false },
      data: { read: true },
    });

    res.json(messages.reverse());
  } catch (err) {
    next(err);
  }
});

// POST /api/messages/:matchId
router.post('/:matchId', requireAuth, async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Content required' });

    const match = await prisma.match.findFirst({
      where: {
        id: req.params.matchId,
        OR: [{ user1Id: req.user.id }, { user2Id: req.user.id }],
      },
    });
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const message = await prisma.message.create({
      data: { matchId: match.id, senderId: req.user.id, content: content.trim() },
    });

    // Emit to the other user
    const otherId = match.user1Id === req.user.id ? match.user2Id : match.user1Id;
    const io = getIo();
    io.to(otherId).emit('new_message', { matchId: match.id, message });

    res.json(message);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
