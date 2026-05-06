import { db } from '@/lib/db';

/**
 * Get the current ISO week number and year
 */
function getCurrentWeekInfo(): { weekNumber: number; year: number } {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)) + 1;
  const weekNumber = Math.ceil(dayOfYear / 7);
  return { weekNumber, year: now.getFullYear() };
}

/**
 * Get direct referrals count for a user (level 1 only)
 */
async function getDirectRefCount(internalId: string): Promise<number> {
  const count = await db.referral.count({
    where: { referrerId: internalId, level: 1 },
  });
  return count;
}

/**
 * Get all downline user IDs recursively up to maxDepth levels
 */
async function getAllDownlineIds(internalId: string, maxDepth: number = 5): Promise<string[]> {
  const allIds: string[] = [];
  const visited = new Set<string>();
  let currentLevelIds: string[] = [internalId];

  for (let depth = 0; depth < maxDepth; depth++) {
    const nextLevelIds: string[] = [];

    // Get direct referrals for all current level users
    const referrals = await db.referral.findMany({
      where: {
        referrerId: { in: currentLevelIds },
        level: 1,
      },
      select: { referredId: true },
    });

    for (const ref of referrals) {
      if (!visited.has(ref.referredId)) {
        visited.add(ref.referredId);
        allIds.push(ref.referredId);
        nextLevelIds.push(ref.referredId);
      }
    }

    if (nextLevelIds.length === 0) break;
    currentLevelIds = nextLevelIds;
  }

  return allIds;
}

/**
 * Calculate group omzet for a user (sum of all investments from user + all downline)
 */
async function calculateGroupOmzet(internalId: string): Promise<number> {
  // Include the user's own investments
  const ownInvestment = await db.investment.aggregate({
    where: { userId: internalId, status: 'active' },
    _sum: { amount: true },
  });

  // Get all downline IDs
  const downlineIds = await getAllDownlineIds(internalId, 5);

  let downlineOmzet = 0;
  if (downlineIds.length > 0) {
    const downlineInvestment = await db.investment.aggregate({
      where: { userId: { in: downlineIds }, status: 'active' },
      _sum: { amount: true },
    });
    downlineOmzet = downlineInvestment._sum.amount || 0;
  }

  return (ownInvestment._sum.amount || 0) + downlineOmzet;
}

/**
 * Simple Rupiah formatting (avoid circular deps)
 */
function formatRupiahSimple(amount: number): string {
  return 'Rp' + Math.floor(amount).toLocaleString('id-ID');
}

/**
 * Check and credit salary bonus for a user.
 * If the user meets the criteria (minimum direct referrals + minimum group omzet),
 * create a SalaryBonus entry and credit to user's profitBalance.
 *
 * Uses Prisma transaction for safety.
 */
export async function checkAndCreditSalaryBonus(userId: string): Promise<{
  success: boolean;
  message: string;
  amount?: number;
  alreadyClaimed?: boolean;
}> {
  const { weekNumber, year } = getCurrentWeekInfo();

  return await db.$transaction(async (tx) => {
    // Get active salary config
    const config = await tx.salaryConfig.findFirst({
      where: { isActive: true },
    });

    if (!config) {
      return {
        success: false,
        message: 'Konfigurasi gaji mingguan tidak ditemukan atau tidak aktif',
      };
    }

    // Check if already claimed for this week
    const existingBonus = await tx.salaryBonus.findUnique({
      where: { userId_weekNumber_year: { userId, weekNumber, year } },
    });

    if (existingBonus) {
      return {
        success: false,
        message: 'Gaji mingguan sudah diklaim untuk minggu ini',
        alreadyClaimed: true,
      };
    }

    // Count direct referrals (level 1)
    const directRefs = await getDirectRefCount(userId);

    // Calculate group omzet
    const groupOmzet = await calculateGroupOmzet(userId);

    // Check eligibility
    const meetsRefRequirement = directRefs >= config.minDirectRefs;
    const meetsOmzetRequirement = groupOmzet >= config.minGroupOmzet;

    if (!meetsRefRequirement || !meetsOmzetRequirement) {
      return {
        success: false,
        message: `Belum memenuhi syarat. Dibutuhkan minimal ${config.minDirectRefs} referral langsung (saat ini: ${directRefs}) dan omzet grup ${formatRupiahSimple(config.minGroupOmzet)} (saat ini: ${formatRupiahSimple(groupOmzet)})`,
      };
    }

    // Credit salary bonus
    const salaryAmount = config.salaryAmount;

    // Update user's profitBalance
    await tx.user.update({
      where: { id: userId },
      data: {
        profitBalance: { increment: salaryAmount },
        totalProfit: { increment: salaryAmount },
      },
    });

    // Create SalaryBonus entry
    await tx.salaryBonus.create({
      data: {
        userId,
        weekNumber,
        year,
        amount: salaryAmount,
        directRefs,
        groupOmzet,
        status: 'paid',
      },
    });

    // Create BonusLog entry
    await tx.bonusLog.create({
      data: {
        userId,
        fromUserId: userId, // Self-triggered salary bonus
        type: 'salary',
        level: 0,
        amount: salaryAmount,
        description: `Gaji mingguan Minggu ${weekNumber}/${year} - ${directRefs} referral, omzet ${formatRupiahSimple(groupOmzet)}`,
      },
    });

    return {
      success: true,
      message: `Gaji mingguan ${formatRupiahSimple(salaryAmount)} berhasil dikreditkan`,
      amount: salaryAmount,
    };
  });
}

/**
 * Get user's salary bonus eligibility information
 */
export async function getUserSalaryEligibility(userId: string): Promise<{
  directRefs: number;
  groupOmzet: number;
  minDirectRefs: number;
  minGroupOmzet: number;
  salaryAmount: number;
  isEligible: boolean;
  isActive: boolean;
  refProgress: number;
  omzetProgress: number;
}> {
  // Get active salary config
  const config = await db.salaryConfig.findFirst({
    where: { isActive: true },
  });

  const isActive = !!config;
  const minDirectRefs = config?.minDirectRefs ?? 10;
  const minGroupOmzet = config?.minGroupOmzet ?? 1000000;
  const salaryAmount = config?.salaryAmount ?? 25000;

  // Count direct referrals
  const directRefs = await getDirectRefCount(userId);

  // Calculate group omzet
  const groupOmzet = await calculateGroupOmzet(userId);

  const meetsRefRequirement = directRefs >= minDirectRefs;
  const meetsOmzetRequirement = groupOmzet >= minGroupOmzet;
  const isEligible = isActive && meetsRefRequirement && meetsOmzetRequirement;

  const refProgress = Math.min((directRefs / minDirectRefs) * 100, 100);
  const omzetProgress = Math.min((groupOmzet / minGroupOmzet) * 100, 100);

  return {
    directRefs,
    groupOmzet,
    minDirectRefs,
    minGroupOmzet,
    salaryAmount,
    isEligible,
    isActive,
    refProgress,
    omzetProgress,
  };
}
