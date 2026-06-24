const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { requireAuth, requireProfileComplete } = require('../middleware/auth');
const { getIo } = require('../socket');

const prisma = new PrismaClient();

// POST /api/likes/:userId - like or pass
router.post('/:userId', requireAuth, requireProfileComplete, async (req, res, next) => {
  try {
    const { action } = req.body; // "like" | "pass"
    const targetId = req.params.userId;

    if (req.user.id === targetId) return res.status(400).json({ error: 'Cannot like yourself' });

    if (action === 'pass') {
      // Record a pass (as a like with no match intent - reuse Like table with a flag)
      // For simplicity we just return — passes don't need storage unless we want "undo"
      return res.json({ action: 'passed' });
    }

    // Create like
    const like = await prisma.like.upsert({
      where: { senderId_receiverId: { senderId: req.user.id, receiverId: targetId } },
      create: { senderId: req.user.id, receiverId: targetId, source: 'SELF' },
      update: {},
    });

    // Check for mutual like → create match
    const mutual = await prisma.like.findUnique({
      where: { senderId_receiverId: { senderId: targetId, receiverId: req.user.id } },
    });

    let match = null;
    if (mutual) {
      const [u1, u2] = [req.user.id, targetId].sort();
      match = await prisma.match.upsert({
        where: { user1Id_user2Id: { user1Id: u1, user2Id: u2 } },
        create: { user1Id: u1, user2Id: u2, status: 'MATCHED' },
        update: {},
      });

      // Notify both users via socket
      const io = getIo();
      io.to(req.user.id).emit('new_match', { matchId: match.id, userId: targetId });
      io.to(targetId).emit('new_match', { matchId: match.id, userId: req.user.id });
    }

    res.json({ liked: true, matched: !!match, matchId: match?.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
