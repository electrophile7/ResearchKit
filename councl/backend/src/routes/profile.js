const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');
const { calculateStrataTier } = require('../utils/strata');

const prisma = new PrismaClient();

// GET /api/profile/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: req.user.id },
      include: { media: { orderBy: { order: 'asc' } }, promptAnswers: { include: { prompt: true } }, preferences: true },
    });
    res.json({ user: req.user, profile });
  } catch (err) {
    next(err);
  }
});

// POST /api/profile/basic - step 1: basic info
router.post('/basic', requireAuth, async (req, res, next) => {
  try {
    const { firstName, lastName, dateOfBirth, gender, bio } = req.body;
    const profile = await prisma.profile.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, firstName, lastName, dateOfBirth: new Date(dateOfBirth), gender, bio },
      update: { firstName, lastName, dateOfBirth: new Date(dateOfBirth), gender, bio },
    });
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

// POST /api/profile/questionnaire - full questionnaire
router.post('/questionnaire', requireAuth, async (req, res, next) => {
  try {
    const {
      latitude, longitude, city, state, country, maxDistanceMiles,
      heightInches, ethnicity, religion,
      educationLevel, school, occupation, incomeRange,
      relationshipType, datingIntention, childrenStatus, familyPlan,
      alcoholUse, smokingUse, marijuanaUse, drugUse,
      politicalView, numberOfSiblings, parentalMaritalStatus,
    } = req.body;

    const strataTier = calculateStrataTier(educationLevel, incomeRange);

    const profile = await prisma.profile.upsert({
      where: { userId: req.user.id },
      create: {
        userId: req.user.id,
        firstName: '', // will be set in /basic step
        latitude, longitude, city, state, country: country || 'US', maxDistanceMiles,
        heightInches, ethnicity: ethnicity || [], religion,
        educationLevel, school, occupation, incomeRange,
        relationshipType, datingIntention, childrenStatus, familyPlan,
        alcoholUse, smokingUse, marijuanaUse, drugUse,
        politicalView, numberOfSiblings, parentalMaritalStatus,
      },
      update: {
        latitude, longitude, city, state, country, maxDistanceMiles,
        heightInches, ethnicity: ethnicity || [], religion,
        educationLevel, school, occupation, incomeRange,
        relationshipType, datingIntention, childrenStatus, familyPlan,
        alcoholUse, smokingUse, marijuanaUse, drugUse,
        politicalView, numberOfSiblings, parentalMaritalStatus,
      },
    });

    // Update user strata
    await prisma.user.update({ where: { id: req.user.id }, data: { strataTier } });

    res.json({ profile, strataTier });
  } catch (err) {
    next(err);
  }
});

// POST /api/profile/preferences
router.post('/preferences', requireAuth, async (req, res, next) => {
  try {
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const preferences = await prisma.matchPreferences.upsert({
      where: { profileId: profile.id },
      create: { profileId: profile.id, ...req.body },
      update: req.body,
    });
    res.json(preferences);
  } catch (err) {
    next(err);
  }
});

// POST /api/profile/prompts
router.post('/prompts', requireAuth, async (req, res, next) => {
  try {
    const { answers } = req.body; // [{ promptId, answer, order }]
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    // Replace existing prompt answers
    await prisma.promptAnswer.deleteMany({ where: { profileId: profile.id } });
    const created = await prisma.promptAnswer.createMany({
      data: answers.slice(0, 3).map(a => ({
        profileId: profile.id,
        promptId: a.promptId,
        answer: a.answer,
        order: a.order,
      })),
    });
    res.json(created);
  } catch (err) {
    next(err);
  }
});

// POST /api/profile/complete - mark profile as complete
router.post('/complete', requireAuth, async (req, res, next) => {
  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: req.user.id },
      include: { media: true, promptAnswers: true },
    });
    if (!profile) return res.status(400).json({ error: 'No profile found' });
    if (profile.media.length < 1) return res.status(400).json({ error: 'At least 1 photo required' });
    if (profile.promptAnswers.length < 2) return res.status(400).json({ error: 'At least 2 prompt answers required' });

    await prisma.user.update({ where: { id: req.user.id }, data: { isProfileComplete: true } });
    res.json({ message: 'Profile complete' });
  } catch (err) {
    next(err);
  }
});

// GET /api/profile/prompts - list available prompts
router.get('/prompts/list', async (req, res, next) => {
  try {
    const prompts = await prisma.prompt.findMany({ where: { isActive: true } });
    res.json(prompts);
  } catch (err) {
    next(err);
  }
});

// PUT /api/profile/strata-opt-in
router.put('/strata-opt-in', requireAuth, async (req, res, next) => {
  try {
    const { allowOutsideStrata } = req.body;
    await prisma.user.update({ where: { id: req.user.id }, data: { allowOutsideStrata } });
    res.json({ allowOutsideStrata });
  } catch (err) {
    next(err);
  }
});

// GET /api/profile/:userId - view another user's profile
router.get('/:userId', requireAuth, async (req, res, next) => {
  try {
    const profile = await prisma.profile.findFirst({
      where: { userId: req.params.userId },
      include: {
        media: { orderBy: { order: 'asc' } },
        promptAnswers: { include: { prompt: true }, orderBy: { order: 'asc' } },
      },
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    // Strip sensitive fields
    const { incomeRange, incomeVerified, ...safeProfile } = profile;
    res.json(safeProfile);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
