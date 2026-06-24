// Compatibility quotient: 0-100 score between a main user and a candidate
// Weights represent importance of each dimension

const WEIGHTS = {
  religion: 12,
  politics: 10,
  familyPlan: 15,
  childrenStatus: 10,
  datingIntention: 12,
  relationshipType: 10,
  alcoholUse: 5,
  smokingUse: 5,
  marijuanaUse: 5,
  drugUse: 5,
  ageRange: 6,
  distance: 5,
  education: 4,
  ethnicity: 6,  // only if preference set
};

// council boost: each additional council member who independently liked the same
// candidate adds 5 points (max 15)
const COUNCIL_MEMBER_BOOST = 5;

function scoreField(userPref, candidateValue, options = {}) {
  if (!userPref || userPref.length === 0) return 1; // no preference = full score
  if (Array.isArray(userPref)) {
    return userPref.includes(candidateValue) ? 1 : 0;
  }
  return userPref === candidateValue ? 1 : 0;
}

function calculateCompatibility(mainUserProfile, mainPreferences, candidateProfile, councilLikeCount = 0) {
  let totalWeight = 0;
  let earnedScore = 0;

  function add(weight, score) {
    totalWeight += weight;
    earnedScore += weight * score;
  }

  // Religion
  add(WEIGHTS.religion, scoreField(mainPreferences?.religionPreference, candidateProfile.religion));

  // Politics
  add(WEIGHTS.politics, mainUserProfile.politicalView === candidateProfile.politicalView ? 1 :
    arePoliticsClose(mainUserProfile.politicalView, candidateProfile.politicalView) ? 0.5 : 0);

  // Family plan
  add(WEIGHTS.familyPlan, scoreField(mainPreferences?.familyPlan, candidateProfile.familyPlan));

  // Children status
  add(WEIGHTS.childrenStatus, scoreField(mainPreferences?.familyPlan, candidateProfile.familyPlan));

  // Dating intention
  add(WEIGHTS.datingIntention, scoreField(mainPreferences?.datingIntention, candidateProfile.datingIntention));

  // Relationship type
  add(WEIGHTS.relationshipType, scoreField(mainPreferences?.relationshipType, candidateProfile.relationshipType));

  // Vices
  if (!mainPreferences?.allowDrugUse) {
    add(WEIGHTS.drugUse, candidateProfile.drugUse === 'NEVER' ? 1 : 0);
  } else {
    add(WEIGHTS.drugUse, 1);
  }

  if (!mainPreferences?.allowSmoking) {
    add(WEIGHTS.smokingUse, candidateProfile.smokingUse === 'NEVER' ? 1 : 0);
  } else {
    add(WEIGHTS.smokingUse, 1);
  }

  if (!mainPreferences?.allowMarijuana) {
    add(WEIGHTS.marijuanaUse, candidateProfile.marijuanaUse === 'NEVER' ? 1 : 0);
  } else {
    add(WEIGHTS.marijuanaUse, 1);
  }

  // Age range
  if (candidateProfile.dateOfBirth && mainPreferences) {
    const candidateAge = getAge(candidateProfile.dateOfBirth);
    const inRange = candidateAge >= mainPreferences.minAge && candidateAge <= mainPreferences.maxAge;
    add(WEIGHTS.ageRange, inRange ? 1 : 0);
  }

  // Ethnicity (only if preference set)
  if (mainPreferences?.ethnicityPreference?.length > 0) {
    const overlap = candidateProfile.ethnicity?.some(e =>
      mainPreferences.ethnicityPreference.includes(e)
    );
    add(WEIGHTS.ethnicity, overlap ? 1 : 0);
  }

  let base = totalWeight > 0 ? (earnedScore / totalWeight) * 100 : 50;

  // Council boost
  const boost = Math.min(councilLikeCount * COUNCIL_MEMBER_BOOST, 15);
  const score = Math.min(100, Math.round(base + boost));

  return score;
}

function arePoliticsClose(a, b) {
  const order = ['VERY_LIBERAL', 'LIBERAL', 'MODERATE', 'CONSERVATIVE', 'VERY_CONSERVATIVE'];
  const ia = order.indexOf(a);
  const ib = order.indexOf(b);
  if (ia === -1 || ib === -1) return false;
  return Math.abs(ia - ib) === 1;
}

function getAge(dateOfBirth) {
  const diff = Date.now() - new Date(dateOfBirth).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

module.exports = { calculateCompatibility };
