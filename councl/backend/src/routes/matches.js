const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/matches
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const matches = await prisma.match.findMany({
      where: {
        OR: [{ user1Id: req.user.id }, { user2Id: req.user.id }],
        status: 'MATCHED',
      },
      include: {
        user1: { include: { profile: { include: { media: { orderBy: { order: 'asc' }, take: 1 } } } } },
        user2: { include: { profile: { include: { media: { orderBy: { order: 'asc' }, take: 1 } } } } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = matches.map(m => {
      const other = m.user1Id === req.user.id ? m.user2 : m.user1;
      return {
        matchId: m.id,
        createdAt: m.createdAt,
        otherUser: {
          id: other.id,
          firstName: other.profile?.firstName,
          photo: other.profile?.media?.[0]?.url,
        },
        lastMessage: m.messages[0] || null,
        unreadCount: 0, // TODO: track read state
      };
    });

    res.json(formatted);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/matches/:matchId - unmatch
router.delete('/:matchId', requireAuth, async (req, res, next) => {
  try {
    const match = await prisma.match.findFirst({
      where: {
        id: req.params.matchId,
        OR: [{ user1Id: req.user.id }, { user2Id: req.user.id }],
      },
    });
    if (!match) return res.status(404).json({ error: 'Match not found' });
    await prisma.match.delete({ where: { id: match.id } });
    res.json({ message: 'Unmatched' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
