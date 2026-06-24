// Strata tier 1 (highest) to 5 (lowest)
// Based on education level + income bracket

const EDUCATION_SCORE = {
  DOCTORATE: 5,
  MASTERS: 4,
  BACHELORS: 3,
  ASSOCIATES: 2,
  TRADE_SCHOOL: 2,
  SOME_COLLEGE: 1,
  HIGH_SCHOOL: 0,
  OTHER: 1,
};

const INCOME_SCORE = {
  'under-25k': 0,
  '25k-50k': 1,
  '50k-75k': 2,
  '75k-100k': 3,
  '100k-150k': 4,
  '150k-200k': 5,
  '200k-300k': 6,
  '300k+': 7,
};

function calculateStrataTier(educationLevel, incomeRange) {
  const eduScore = EDUCATION_SCORE[educationLevel] ?? 1;
  const incomeScore = INCOME_SCORE[incomeRange] ?? 1;
  const combined = eduScore + incomeScore;

  // combined range: 0-12 -> tier 5-1
  if (combined >= 9) return 1;
  if (combined >= 7) return 2;
  if (combined >= 5) return 3;
  if (combined >= 3) return 4;
  return 5;
}

// Returns tier range visible to a user
function getVisibleTiers(userTier, allowOutside) {
  if (!allowOutside) return [userTier];
  const min = Math.max(1, userTier - 1);
  const max = Math.min(5, userTier + 1);
  const tiers = [];
  for (let t = min; t <= max; t++) tiers.push(t);
  return tiers;
}

module.exports = { calculateStrataTier, getVisibleTiers };
