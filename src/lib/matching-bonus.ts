import { db } from '@/lib/db';

/**
 * Default matching profit rates per level (percentages)
 * Level 1: 5%, Level 2: 4%, Level 3: 3%, Level 4: 2%, Level 5: 1%
 *
 * Matching Profit: You earn a percentage of the TOTAL PROFIT earned by your
 * downline members at each level. No binary legs, no weaker leg principle.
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
 * Get total profit earned by a user from all sources:
 * - Investment totalProfitEarned
 * - Purchase profitEarned
 */
async function getUserTotalProfit(userId: string): Promise<number> {
  // Total profit from investments (both active and completed)
  const investResult = await db.investment.aggregate({
    where: { userId, status: { in: ['active', 'completed'] } },
    _sum: { totalProfitEarned: true },
  });

  // Total profit from product purchases (both active and completed)
  const purchaseResult = await db.purchase.aggregate({
    where: { userId, status: { in: ['active', 'completed'] } },
    _sum: { profitEarned: true },
  });

  return (investResult._sum.totalProfitEarned || 0) + (purchaseResult._sum.profitEarned || 0);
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
 * Get downline user IDs at a specific level (1-indexed).
 * Level 1 = direct referrals, Level 2 = referrals of referrals, etc.
 * Returns { levelN: [userId1, userId2, ...], ... } for each level up to maxLevel.
 */
async function getDownlineByLevel(userId: string, maxLevel: number = 5): Promise<Map<number, string[]>> {
  const levelMap = new Map<number, string[]>();
  const visited = new Set<string>();
  let currentLevelIds = await getDirectReferrals(userId);

  for (let level = 1; level <= maxLevel; level++) {
    if (currentLevelIds.length === 0) break;

    const nextLevelIds: string[] = [];
    const thisLevelIds: string[] = [];

    for (const id of currentLevelIds) {
      if (visited.has(id)) continue;
      visited.add(id);
      thisLevelIds.push(id);

      const refs = await getDirectReferrals(id);
      nextLevelIds.push(...refs);
    }

    levelMap.set(level, thisLevelIds);
    currentLevelIds = nextLevelIds;
  }

  return levelMap;
}

/**
 * Count total downline members per level
 */
async function getDownlineCountByLevel(userId: string, maxLevel: number = 5): Promise<Map<number, number>> {
  const levelMap = await getDownlineByLevel(userId, maxLevel);
  const countMap = new Map<number, number>();
  for (const [level, ids] of levelMap) {
    countMap.set(level, ids.length);
  }
  return countMap;
}

/**
 * Calculate matching profit bonus for a user.
 *
 * Matching Profit: For each level 1-5 of the user's downline:
 *   - Get all members at that level
 *   - Sum up their total profit earned (from investments + purchases)
 *   - Bonus = totalProfit × rate%
 *
 * No binary legs, no weaker leg principle. Just straightforward profit matching.
 *
 * @param userId - Internal DB user ID
 * @returns Object with calculation details per level
 */
export async function calculateMatchingBonus(userId: string): Promise<{
  totalBonus: number;
  levels: Array<{
    level: number;
    rate: number;
    profitOmzet: number;  // Total profit from downline at this level
    memberCount: number;  // Number of members at this level
    amount: number;       // Bonus amount = profitOmzet × rate%
    // Legacy fields for DB compatibility (set to 0)
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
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

  const downlineByLevel = await getDownlineByLevel(userId, 5);

  const levelResults: Array<{
    level: number;
    rate: number;
    profitOmzet: number;
    memberCount: number;
    amount: number;
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
  }> = [];

  let totalBonus = 0;

  for (let level = 1; level <= 5; level++) {
    const rate = rates[level];
    if (!rate || rate <= 0) continue;

    const memberIds = downlineByLevel.get(level) || [];
    let profitOmzet = 0;

    // Sum total profit earned by all members at this level
    for (const memberId of memberIds) {
      profitOmzet += await getUserTotalProfit(memberId);
    }

    const amount = Math.floor(profitOmzet * (rate / 100));

    levelResults.push({
      level,
      rate,
      profitOmzet,
      memberCount: memberIds.length,
      amount,
      // Legacy fields for DB compatibility
      leftOmzet: 0,
      rightOmzet: 0,
      matchedOmzet: profitOmzet,
    });

    totalBonus += amount;
  }

  return { totalBonus, levels: levelResults };
}

/**
 * Calculate and credit matching profit bonus for a user.
 * Creates MatchingBonus records and BonusLog entries, credits profitBalance.
 * Uses Prisma transaction for atomicity.
 */
export async function creditMatchingBonus(userId: string): Promise<{
  totalBonus: number;
  levels: Array<{
    level: number;
    rate: number;
    profitOmzet: number;
    memberCount: number;
    amount: number;
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
  }>;
}> {
  const calculation = await calculateMatchingBonus(userId);

  if (calculation.totalBonus <= 0) {
    return calculation;
  }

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

      // Create MatchingBonus record (use matchedOmzet for profitOmzet for DB compatibility)
      await tx.matchingBonus.create({
        data: {
          userId,
          leftOmzet: 0, // No longer used for binary
          rightOmzet: 0, // No longer used for binary
          matchedOmzet: lvl.profitOmzet, // Repurposed: total profit from downline at this level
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
          fromUserId: userId,
          type: 'matching',
          level: lvl.level,
          amount: lvl.amount,
          description: `Bonus Matching Profit Level ${lvl.level} - Profit Downline: ${formatRupiahSimple(lvl.profitOmzet)} (${lvl.memberCount} member) x ${lvl.rate}%`,
        },
      });
    }
  });

  return calculation;
}

/**
 * Get user's current matching profit info
 */
export async function getUserMatchingInfo(userId: string): Promise<{
  totalDownlineProfit: number;  // Total profit from all downline levels
  totalDownlineMembers: number; // Total downline members across all levels
  potentialBonus: number;
  levels: Array<{
    level: number;
    rate: number;
    profitOmzet: number;
    memberCount: number;
    amount: number;
    leftOmzet: number;
    rightOmzet: number;
    matchedOmzet: number;
  }>;
  levelMembers: Array<{
    level: number;
    count: number;
  }>;
  totalMatchingEarned: number;
}> {
  const calculation = await calculateMatchingBonus(userId);
  const downlineByLevel = await getDownlineByLevel(userId, 5);

  // Calculate totals
  let totalDownlineProfit = 0;
  let totalDownlineMembers = 0;
  const levelMembers: Array<{ level: number; count: number }> = [];

  for (const [level, ids] of downlineByLevel) {
    totalDownlineMembers += ids.length;
    levelMembers.push({ level, count: ids.length });
  }

  for (const lvl of calculation.levels) {
    totalDownlineProfit += lvl.profitOmzet;
  }

  // Get total matching bonus already earned
  const matchingTotal = await db.bonusLog.aggregate({
    where: { userId, type: 'matching' },
    _sum: { amount: true },
  });

  return {
    totalDownlineProfit,
    totalDownlineMembers,
    potentialBonus: calculation.totalBonus,
    levels: calculation.levels,
    levelMembers,
    totalMatchingEarned: matchingTotal._sum.amount || 0,
  };
}

/**
 * Simple Rupiah formatting without importing from auth.ts (to avoid circular deps)
 */
function formatRupiahSimple(amount: number): string {
  return 'Rp' + Math.floor(amount).toLocaleString('id-ID');
}
