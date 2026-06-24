const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { requireAuth, requireProfileComplete } = require('../middleware/auth');
const { getVisibleTiers } = require('../utils/strata');
const { calculateCompatibility } = require('../utils/compatibility');

const prisma = new PrismaClient();

// Haversine distance in miles between two lat/lng points
function distanceMiles(lat1, lon1, lat2, lon2) {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getAge(dob) {
  return Math.floor((Date.now() - new Date(dob)) / (1000 * 60 * 60 * 24 * 365.25));
}

// GET /api/discovery/feed?page=0
router.get('/feed', requireAuth, requireProfileComplete, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 0;
    const limit = 20;

    const myProfile = await prisma.profile.findUnique({
      where: { userId: req.user.id },
      include: { preferences: true },
    });
    if (!myProfile) return res.status(400).json({ error: 'Profile not found' });

    const prefs = myProfile.preferences;
    const visibleTiers = getVisibleTiers(req.user.strataTier, req.user.allowOutsideStrata);

    // Get users already seen (liked or passed)
    const alreadySeen = await prisma.like.findMany({
      where: { senderId: req.user.id },
      select: { receiverId: true },
    });
    const seenIds = alreadySeen.map(l => l.receiverId);
    seenIds.push(req.user.id);

    // Fetch candidates in strata with basic filters
    const genderFilter = prefs?.genderPreference?.length
      ? { gender: { in: prefs.genderPreference } }
      : {};

    const candidates = await prisma.profile.findMany({
      where: {
        userId: { notIn: seenIds },
        user: { strataTier: { in: visibleTiers }, isProfileComplete: true },
        ...genderFilter,
      },
      include: {
        media: { orderBy: { order: 'asc' }, take: 5 },
        promptAnswers: { include: { prompt: true }, orderBy: { order: 'asc' } },
        user: { select: { id: true, strataTier: true } },
      },
      skip: page * limit,
      take: limit * 3, // over-fetch for filtering
    });

    // Apply age, distance, height, ethnicity filters in-memory
    const filtered = candidates.filter(c => {
      if (!c.dateOfBirth) return false;
      const age = getAge(c.dateOfBirth);
      if (prefs && (age < prefs.minAge || age > prefs.maxAge)) return false;

      if (myProfile.latitude && c.latitude) {
        const dist = distanceMiles(myProfile.latitude, myProfile.longitude, c.latitude, c.longitude);
        const maxDist = prefs?.maxDistanceMiles || myProfile.maxDistanceMiles;
        if (dist > maxDist) return false;
      }

      if (prefs?.minHeightInches && c.heightInches && c.heightInches < prefs.minHeightInches) return false;
      if (prefs?.maxHeightInches && c.heightInches && c.heightInches > prefs.maxHeightInches) return false;

      if (prefs?.ethnicityPreference?.length && c.ethnicity?.length) {
        const overlap = c.ethnicity.some(e => prefs.ethnicityPreference.includes(e));
        if (!overlap) return false;
      }

      return true;
    }).slice(0, limit);

    // Attach compatibility score and strata label
    const withScores = filtered.map(c => {
      const score = calculateCompatibility(myProfile, prefs, c);
      const strataDiff = c.user.strataTier - req.user.strataTier;
      const strataLabel = strataDiff === 0 ? null : strataDiff > 0 ? 'outside-strata-lower' : 'outside-strata-higher';
      const { user, ...profileData } = c;
      return { ...profileData, compatibilityScore: score, strataLabel };
    });

    // Sort by compatibility score
    withScores.sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    res.json({ profiles: withScores, page, hasMore: withScores.length === limit });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
