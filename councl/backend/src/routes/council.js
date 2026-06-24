const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { requireAuth, requireProfileComplete } = require('../middleware/auth');
const { calculateCompatibility } = require('../utils/compatibility');
const { sendCouncilInviteEmail } = require('../services/email');
const { getIo } = require('../socket');

const prisma = new PrismaClient();

// GET /api/council/my - get my council
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    let council = await prisma.council.findFirst({
      where: { ownerId: req.user.id },
      include: {
        members: { include: { user: { include: { profile: { include: { media: { take: 1 } } } } } } },
      },
    });
    if (!council) {
      council = await prisma.council.create({
        data: { ownerId: req.user.id },
        include: { members: true },
      });
    }
    res.json(council);
  } catch (err) {
    next(err);
  }
});

// POST /api/council/invite - invite someone to your council
router.post('/invite', requireAuth, async (req, res, next) => {
  try {
    const { email, phone } = req.body;

    // Get or create council
    let council = await prisma.council.findFirst({ where: { ownerId: req.user.id }, include: { members: true } });
    if (!council) {
      council = await prisma.council.create({ data: { ownerId: req.user.id }, include: { members: true } });
    }

    const activeMembers = council.members.filter(m => m.status !== 'DECLINED' && m.status !== 'REMOVED');
    if (activeMembers.length >= 3) {
      return res.status(400).json({ error: 'Council is full (max 3 members)' });
    }

    // Find invited user
    const invitee = await prisma.user.findFirst({ where: email ? { email } : { phone } });
    if (!invitee) return res.status(404).json({ error: 'User not found' });
    if (invitee.id === req.user.id) return res.status(400).json({ error: 'Cannot invite yourself' });

    const existing = council.members.find(m => m.userId === invitee.id);
    if (existing && existing.status !== 'DECLINED') {
      return res.status(400).json({ error: 'Already invited' });
    }

    const member = await prisma.councilMember.create({
      data: { councilId: council.id, userId: invitee.id },
    });

    // Send invite email
    if (invitee.email) {
      await sendCouncilInviteEmail(invitee.email, req.user, member.inviteToken);
    }

    // Notify via socket
    const io = getIo();
    io.to(invitee.id).emit('council_invite', { councilId: council.id, ownerId: req.user.id });

    res.json(member);
  } catch (err) {
    next(err);
  }
});

// POST /api/council/invite/:token/respond
router.post('/invite/:token/respond', requireAuth, async (req, res, next) => {
  try {
    const { accept } = req.body;
    const member = await prisma.councilMember.findUnique({ where: { inviteToken: req.params.token } });
    if (!member) return res.status(404).json({ error: 'Invite not found' });
    if (member.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    await prisma.councilMember.update({
      where: { id: member.id },
      data: { status: accept ? 'ACTIVE' : 'DECLINED', joinedAt: accept ? new Date() : null },
    });

    res.json({ accepted: accept });
  } catch (err) {
    next(err);
  }
});

// GET /api/council/memberships - councils I'm a member of
router.get('/memberships', requireAuth, async (req, res, next) => {
  try {
    const memberships = await prisma.councilMember.findMany({
      where: { userId: req.user.id, status: 'ACTIVE' },
      include: {
        council: {
          include: {
            owner: { include: { profile: { include: { media: { take: 1 } } } } },
          },
        },
      },
    });
    res.json(memberships);
  } catch (err) {
    next(err);
  }
});

// GET /api/council/:councilId/feed - council member browsing feed for the owner
router.get('/:councilId/feed', requireAuth, async (req, res, next) => {
  try {
    const membership = await prisma.councilMember.findFirst({
      where: { councilId: req.params.councilId, userId: req.user.id, status: 'ACTIVE' },
    });
    if (!membership) return res.status(403).json({ error: 'Not a council member' });

    const council = await prisma.council.findUnique({ where: { id: req.params.councilId } });

    // Get owner's profile and preferences for compatibility scoring
    const ownerProfile = await prisma.profile.findUnique({
      where: { userId: council.ownerId },
      include: { preferences: true },
    });

    // Get candidates already liked by this council member for this council
    const alreadyLiked = await prisma.councilLike.findMany({
      where: { councilId: req.params.councilId, likerId: req.user.id },
      select: { candidateId: true },
    });
    const likedIds = alreadyLiked.map(l => l.candidateId);
    likedIds.push(council.ownerId);

    const candidates = await prisma.profile.findMany({
      where: {
        userId: { notIn: likedIds },
        user: { isProfileComplete: true },
      },
      include: {
        media: { orderBy: { order: 'asc' }, take: 5 },
        promptAnswers: { include: { prompt: true }, orderBy: { order: 'asc' } },
        user: { select: { id: true, strataTier: true } },
      },
      take: 20,
    });

    const withScores = candidates.map(c => ({
      ...c,
      compatibilityScore: calculateCompatibility(ownerProfile, ownerProfile?.preferences, c),
    }));

    res.json(withScores);
  } catch (err) {
    next(err);
  }
});

// POST /api/council/:councilId/like/:candidateId - council member likes on owner's behalf
router.post('/:councilId/like/:candidateId', requireAuth, async (req, res, next) => {
  try {
    const { councilId, candidateId } = req.params;

    const membership = await prisma.councilMember.findFirst({
      where: { councilId, userId: req.user.id, status: 'ACTIVE' },
    });
    if (!membership) return res.status(403).json({ error: 'Not a council member' });

    const council = await prisma.council.findUnique({ where: { id: councilId } });

    // Get owner's profile for compatibility
    const ownerProfile = await prisma.profile.findUnique({
      where: { userId: council.ownerId },
      include: { preferences: true },
    });
    const candidateProfile = await prisma.profile.findFirst({ where: { userId: candidateId } });

    const score = calculateCompatibility(ownerProfile, ownerProfile?.preferences, candidateProfile);

    await prisma.councilLike.upsert({
      where: { councilId_likerId_candidateId: { councilId, likerId: req.user.id, candidateId } },
      create: { councilId, likerId: req.user.id, candidateId, compatibilityScore: score },
      update: {},
    });

    // Notify council owner of a new nomination
    const io = getIo();
    io.to(council.ownerId).emit('council_nomination', { councilId, candidateId, nominatedBy: req.user.id });

    res.json({ nominated: true, compatibilityScore: score });
  } catch (err) {
    next(err);
  }
});

// GET /api/council/meeting - owner views their council meeting (pending nominations)
router.get('/meeting', requireAuth, async (req, res, next) => {
  try {
    const council = await prisma.council.findFirst({ where: { ownerId: req.user.id } });
    if (!council) return res.json([]);

    // Get all council likes not yet reviewed by owner, grouped by candidate
    const nominations = await prisma.councilLike.findMany({
      where: { councilId: council.id, ownerReviewed: false },
      include: {
        liker: { include: { profile: { include: { media: { take: 1 } } } } },
      },
    });

    // Group by candidateId
    const grouped = {};
    for (const nom of nominations) {
      if (!grouped[nom.candidateId]) {
        grouped[nom.candidateId] = { candidateId: nom.candidateId, nominators: [], avgScore: 0 };
      }
      grouped[nom.candidateId].nominators.push({
        userId: nom.likerId,
        name: nom.liker.profile?.firstName,
        photo: nom.liker.profile?.media?.[0]?.url,
      });
    }

    // Fetch candidate profiles
    const candidateIds = Object.keys(grouped);
    const profiles = await prisma.profile.findMany({
      where: { userId: { in: candidateIds } },
      include: {
        media: { orderBy: { order: 'asc' }, take: 5 },
        promptAnswers: { include: { prompt: true }, orderBy: { order: 'asc' } },
      },
    });

    const ownerProfile = await prisma.profile.findUnique({
      where: { userId: req.user.id },
      include: { preferences: true },
    });

    const meeting = profiles.map(p => {
      const group = grouped[p.userId];
      const councilLikeCount = group.nominators.length;
      const score = calculateCompatibility(ownerProfile, ownerProfile?.preferences, p, councilLikeCount);
      return {
        candidate: p,
        nominators: group.nominators,
        compatibilityScore: score,
        councilLikeCount,
      };
    });

    // Sort by score
    meeting.sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    res.json(meeting);
  } catch (err) {
    next(err);
  }
});

// POST /api/council/meeting/:candidateId/decide - owner approves or passes
router.post('/meeting/:candidateId/decide', requireAuth, async (req, res, next) => {
  try {
    const { approve } = req.body;
    const council = await prisma.council.findFirst({ where: { ownerId: req.user.id } });
    if (!council) return res.status(404).json({ error: 'No council found' });

    // Mark all nominations for this candidate as reviewed
    await prisma.councilLike.updateMany({
      where: { councilId: council.id, candidateId: req.params.candidateId },
      data: { ownerReviewed: true, ownerApproved: approve },
    });

    if (approve) {
      // Create a like from the owner to the candidate
      const like = await prisma.like.upsert({
        where: { senderId_receiverId: { senderId: req.user.id, receiverId: req.params.candidateId } },
        create: { senderId: req.user.id, receiverId: req.params.candidateId, source: 'COUNCIL' },
        update: {},
      });

      // Check for mutual like
      const mutual = await prisma.like.findUnique({
        where: { senderId_receiverId: { senderId: req.params.candidateId, receiverId: req.user.id } },
      });

      if (mutual) {
        const [u1, u2] = [req.user.id, req.params.candidateId].sort();
        const match = await prisma.match.upsert({
          where: { user1Id_user2Id: { user1Id: u1, user2Id: u2 } },
          create: { user1Id: u1, user2Id: u2 },
          update: {},
        });
        const io = getIo();
        io.to(req.user.id).emit('new_match', { matchId: match.id, userId: req.params.candidateId });
        io.to(req.params.candidateId).emit('new_match', { matchId: match.id, userId: req.user.id });
        return res.json({ approved: true, matched: true, matchId: match.id });
      }
    }

    res.json({ approved: approve, matched: false });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
