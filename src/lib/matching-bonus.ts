import { db } from '@/lib/db';

/**
 * Default matching bonus rates per level (percentages)
 * Level 1: 5%, Level 2: 4%, Level 3: 3%, Level 4: 2%, Level 5: 1%
 */
const DEFAULT_MATCHING_RATES: Record<number, number> = {
  1: 5,
  2: 4,
  3: 3,
  4: 2,
  5: 1,
};

/**
 * Get the active MatchingConfig, or return defaults if none exists
 */
export async function getMatchingConfig() {
  const config = await db.matchingConfig.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  if (!config) {
    return {
      level1: DEFAULT_MATCHING_RATES[1],
      level2: DEFAULT_MATCHING_RATES[2],
      level3: DEFAULT_MATCHING_RATES[3],
      level4: DEFAULT_MATCHING_RATES[4],
      level5: DEFAULT_MATCHING_RATES[5],
    };
  }

  return {
    level1: config.level1,
    level2: config.level2,
    level3: config.level3,
    level4: config.level4,
    level5: config.level5,
  };
}

/**
 * Get total active investment amount for a user (their personal omzet)
 */
async function getUserOmzet(userId: string): Promise<number> {
  const result = await db.investment.aggregate({
    where: { userId, status: 'active' },
    _sum: { amount: true },
  });
  return result._sum.amount || 0;
}

/**
 * Get all direct referrals (level 1) of a user
 */
async function getDirectReferrals(userId: string): Promise<string[]> {
  const referrals = await db.referral.findMany({
    where: { referrerId: userId, level: 1 },
    select: { referredId: true },
  });
  return referrals.map((r) => r.referredId);
}

/**
 * Recursively get all downline user IDs up to a certain depth
 */
async function getDownlineIds(userId: string, maxDepth: number): Promise<string[]> {
  const allIds: string[] = [];
  let currentLevelIds = await getDirectReferrals(userId);
  const visited = new Set<string>();

  for (let depth = 1; depth <= maxDepth; depth++) {
    if (currentLevelIds.length === 0) break;

    const nextLevelIds: string[] = [];
    for (const id of currentLevelIds) {
      if (visited.has(id)) continue;
      visited.add(id);
      allIds.push(id);

      const refs = await getDirectReferrals(id);
      nextLevelIds.push(...refs);
    }

    currentLevelIds = nextLevelIds;
  }

  return allIds;
}

/**
 * Calculate group omzet for a subtree rooted at a given user
 * (sum of all active investments in that subtree, up to maxDepth levels)
 */
async function calculateGroupOmzet(userId: string, maxDepth: number = 5): Promise<number> {
  let totalOmzet = 0;
  const visited = new Set<string>();
  let currentLevelIds: string[] = [userId];

  for (let depth = 0; depth <= maxDepth; depth++) {
    const nextLevelIds: string[] = [];

    for (const uid of currentLevelIds) {
      if (visited.has(uid)) continue;
      visited.add(uid);

      const omzet = await getUserOmzet(uid);
      totalOmzet += omzet;

      const refs = await getDirectReferrals(uid);
      nextLevelIds.push(...refs);
    }

    currentLevelIds = nextLevelIds;
  }

  return totalOmzet;
}

/**
 * Split direct referrals into left and right groups for binary matching.
 * First referral goes to left, second to right, alternating.
 */
async function getBinaryLegs(userId: string): Promise<{
  leftMembers: string[];
  rightMembers: string[];
}> {
  const directRefs = await db.referral.findMany({
    where: { referrerId: userId, level: 1 },
    select: { referredId: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  const leftMembers: string[] = [];
  const rightMembers: string[] = [];

  directRefs.forEach((ref, index) => {
    if (index % 2 === 0) {
      leftMembers.push(ref.referredId);
    } else {
      rightMembers.push(ref.referredId);
    }
  });

  return { leftMembers, rightMembers };
}

/**
 * Calculate matching bonus for a user.
 *
 * Binary matching: The user's direct referrals are split into left/right legs.
 * For each level 1-5:
 *   - Left omzet = sum of group omzet from left leg members at that depth
 *   - Right omzet = sum of group omzet from right leg members at that depth
 *   - Matched omzet = min(left omzet, right omzet) (weaker leg principle)
 *   - Bonus = matched omzet * rate%
 *
 * @param userId - Internal DB user ID
 * @returns Object with calculation details
 */
export async function calculateMatchingBonus(userId: string): Promise<{
  totalBonus: number;
  levels: Array<{
    level: number;
    rate: number;
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
    amount: number;
  }>;
}> {
  const config = await getMatchingConfig();
  const rates: Record<number, number> = {
    1: config.level1,
    2: config.level2,
    3: config.level3,
    4: config.level4,
    5: config.level5,
  };

  const { leftMembers, rightMembers } = await getBinaryLegs(userId);

  const levelResults: Array<{
    level: number;
    rate: number;
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
    amount: number;
  }> = [];

  let totalBonus = 0;

  // For each level, calculate left and right omzet
  // Level 1: omzet of directly sponsored left/right members
  // Level 2-5: omzet of members at that depth in each leg's subtree
  for (let level = 1; level <= 5; level++) {
    const rate = rates[level];
    if (!rate || rate <= 0) continue;

    let leftOmzet = 0;
    let rightOmzet = 0;

    if (level === 1) {
      // Level 1: direct members' own omzet
      for (const memberId of leftMembers) {
        leftOmzet += await getUserOmzet(memberId);
      }
      for (const memberId of rightMembers) {
        rightOmzet += await getUserOmzet(memberId);
      }
    } else {
      // Higher levels: group omzet from subtrees at that depth
      // For each leg, get members at (level-1) depth down the tree
      for (const memberId of leftMembers) {
        const memberDownlines = await getDownlineIds(memberId, level - 1);
        for (const dlId of memberDownlines) {
          leftOmzet += await getUserOmzet(dlId);
        }
      }
      for (const memberId of rightMembers) {
        const memberDownlines = await getDownlineIds(memberId, level - 1);
        for (const dlId of memberDownlines) {
          rightOmzet += await getUserOmzet(dlId);
        }
      }
    }

    // Weaker leg principle: matched omzet is the minimum
    const matchedOmzet = Math.min(leftOmzet, rightOmzet);
    const amount = Math.floor(matchedOmzet * (rate / 100));

    levelResults.push({
      level,
      rate,
      leftOmzet,
      rightOmzet,
      matchedOmzet,
      amount,
    });

    totalBonus += amount;
  }

  return { totalBonus, levels: levelResults };
}

/**
 * Calculate and credit matching bonus for a user.
 * Creates MatchingBonus records and BonusLog entries, credits profitBalance.
 * Uses Prisma transaction for atomicity.
 */
export async function creditMatchingBonus(userId: string): Promise<{
  totalBonus: number;
  levels: Array<{
    level: number;
    rate: number;
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
    amount: number;
  }>;
}> {
  const calculation = await calculateMatchingBonus(userId);

  if (calculation.totalBonus <= 0) {
    return calculation;
  }

  // Get user info for descriptions
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { name: true, userId: true },
  });

  const userName = user?.name || user?.userId || 'User';

  await db.$transaction(async (tx) => {
    // Credit total bonus to profitBalance
    await tx.user.update({
      where: { id: userId },
      data: {
        profitBalance: { increment: calculation.totalBonus },
      },
    });

    // Create MatchingBonus records and BonusLog entries for each level
    for (const lvl of calculation.levels) {
      if (lvl.amount <= 0) continue;

      // Create MatchingBonus record
      await tx.matchingBonus.create({
        data: {
          userId,
          leftOmzet: lvl.leftOmzet,
          rightOmzet: lvl.rightOmzet,
          matchedOmzet: lvl.matchedOmzet,
          level: lvl.level,
          rate: lvl.rate,
          amount: lvl.amount,
          status: 'paid',
        },
      });

      // Create BonusLog entry
      await tx.bonusLog.create({
        data: {
          userId,
          fromUserId: userId, // Self-generated bonus from matching
          type: 'matching',
          level: lvl.level,
          amount: lvl.amount,
          description: `Bonus Matching Level ${lvl.level} - Kiri: ${formatRupiahSimple(lvl.leftOmzet)}, Kanan: ${formatRupiahSimple(lvl.rightOmzet)}, Match: ${formatRupiahSimple(lvl.matchedOmzet)} x ${lvl.rate}%`,
        },
      });
    }
  });

  return calculation;
}

/**
 * Get user's current matching info (left/right omzet, potential bonus)
 */
export async function getUserMatchingInfo(userId: string): Promise<{
  leftOmzet: number;
  rightOmzet: number;
  matchedOmzet: number;
  totalMatchedBonus: number;
  potentialBonus: number;
  levels: Array<{
    level: number;
    rate: number;
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
    amount: number;
  }>;
  leftMemberCount: number;
  rightMemberCount: number;
  totalMatchingEarned: number;
}> {
  const { leftMembers, rightMembers } = await getBinaryLegs(userId);
  const config = await getMatchingConfig();

  // Calculate total left and right omzet (all levels combined)
  let leftOmzet = 0;
  let rightOmzet = 0;

  for (const memberId of leftMembers) {
    leftOmzet += await calculateGroupOmzet(memberId, 4);
  }
  for (const memberId of rightMembers) {
    rightOmzet += await calculateGroupOmzet(memberId, 4);
  }

  const matchedOmzet = Math.min(leftOmzet, rightOmzet);

  // Calculate potential bonus
  const calculation = await calculateMatchingBonus(userId);

  // Get total matching bonus already earned
  const matchingTotal = await db.bonusLog.aggregate({
    where: { userId, type: 'matching' },
    _sum: { amount: true },
  });

  return {
    leftOmzet,
    rightOmzet,
    matchedOmzet,
    totalMatchedBonus: matchingTotal._sum.amount || 0,
    potentialBonus: calculation.totalBonus,
    levels: calculation.levels,
    leftMemberCount: leftMembers.length,
    rightMemberCount: rightMembers.length,
    totalMatchingEarned: matchingTotal._sum.amount || 0,
  };
}

/**
 * Simple Rupiah formatting without importing from auth.ts (to avoid circular deps)
 */
function formatRupiahSimple(amount: number): string {
  return 'Rp' + Math.floor(amount).toLocaleString('id-ID');
}
