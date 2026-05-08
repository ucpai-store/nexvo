import { db } from '@/lib/db';

/**
 * NEXVO Bonus Salary System
 * 
 * Rules:
 * - Requirement: min 10 direct referrals who have active deposits (new deposit detected by system)
 * - Every week: 2.5% of group omzet (own + all downline active investments)
 * - Maximum: 12 weeks of salary
 * - Auto-credited at 00:00 WIB every Monday via cron service
 * - Once a user reaches 12 weeks, they no longer receive salary bonus
 */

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
 * Get direct referrals who have active deposits
 * A "new active deposit" means the referral has at least one approved deposit
 * AND has at least one active investment
 */
async function getActiveDepositRefCount(internalId: string): Promise<number> {
  // Get all level-1 referrals
  const directRefs = await db.referral.findMany({
    where: { referrerId: internalId, level: 1 },
    select: { referredId: true },
  });

  if (directRefs.length === 0) return 0;

  const refIds = directRefs.map(r => r.referredId);

  // Count how many of them have at least one active investment
  const usersWithActiveInvestments = await db.investment.groupBy({
    by: ['userId'],
    where: {
      userId: { in: refIds },
      status: 'active',
    },
    _count: true,
  });

  return usersWithActiveInvestments.length;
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
 * Calculate group omzet for a user (sum of all active investments from user + all downline)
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
 * Get how many weeks of salary a user has already received
 */
async function getSalaryWeeksReceived(userId: string): Promise<number> {
  const count = await db.salaryBonus.count({
    where: { userId, status: 'paid' },
  });
  return count;
}

/**
 * Simple Rupiah formatting (avoid circular deps)
 */
function formatRupiahSimple(amount: number): string {
  return 'Rp' + Math.floor(amount).toLocaleString('id-ID');
}

/**
 * Check and credit salary bonus for a user.
 * 
 * New logic:
 * - Must have minDirectRefs (default 10) direct referrals with active deposits
 * - Salary = salaryRate% (2.5%) of group omzet
 * - Maximum maxWeeks (12) weeks of salary
 * - Unique per userId+weekNumber+year
 */
export async function checkAndCreditSalaryBonus(userId: string): Promise<{
  success: boolean;
  message: string;
  amount?: number;
  alreadyClaimed?: boolean;
  weekOfTotal?: number;
  maxWeeks?: number;
  weeksRemaining?: number;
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

    const minDirectRefs = config.minDirectRefs;
    const salaryRate = config.salaryRate;
    const maxWeeks = config.maxWeeks;
    const requireActiveDeposit = config.requireActiveDeposit;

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

    // Check how many weeks of salary already received
    const weeksReceived = await getSalaryWeeksReceived(userId);
    if (weeksReceived >= maxWeeks) {
      return {
        success: false,
        message: `Anda sudah menerima gaji mingguan selama ${maxWeeks} minggu. Program gaji telah selesai.`,
        maxWeeks,
      };
    }

    // Count direct referrals (total level-1)
    const directRefs = await getDirectRefCount(userId);

    // Count direct refs with active deposits (if required)
    const activeRefDeposits = requireActiveDeposit
      ? await getActiveDepositRefCount(userId)
      : directRefs;

    // Calculate group omzet
    const groupOmzet = await calculateGroupOmzet(userId);

    // Check eligibility: must have enough direct refs WITH active deposits
    const effectiveRefs = requireActiveDeposit ? activeRefDeposits : directRefs;
    const meetsRefRequirement = effectiveRefs >= minDirectRefs;

    if (!meetsRefRequirement) {
      return {
        success: false,
        message: `Belum memenuhi syarat. Dibutuhkan minimal ${minDirectRefs} referral langsung dengan deposit aktif (saat ini: ${effectiveRefs})`,
      };
    }

    // Calculate salary: salaryRate% of group omzet
    const salaryAmount = Math.floor(groupOmzet * (salaryRate / 100));

    // Minimum salary amount (at least 1 if eligible)
    if (salaryAmount <= 0) {
      return {
        success: false,
        message: `Omzet grup Anda saat ini ${formatRupiahSimple(groupOmzet)}, gaji ${salaryRate}% = ${formatRupiahSimple(0)}. Tidak dapat dikreditkan.`,
      };
    }

    const currentWeekOfTotal = weeksReceived + 1;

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
        weekOfTotal: currentWeekOfTotal,
        amount: salaryAmount,
        baseOmzet: groupOmzet,
        salaryRate,
        activeRefDeposits: effectiveRefs,
        directRefs,
        groupOmzet,
        status: 'paid',
      },
    });

    // Create BonusLog entry
    await tx.bonusLog.create({
      data: {
        userId,
        fromUserId: userId,
        type: 'salary',
        level: 0,
        amount: salaryAmount,
        description: `Gaji mingguan Minggu ${weekNumber}/${year} (${currentWeekOfTotal}/${maxWeeks}) - ${effectiveRefs} referral aktif, omzet ${formatRupiahSimple(groupOmzet)}, rate ${salaryRate}%`,
      },
    });

    return {
      success: true,
      message: `Gaji mingguan ${formatRupiahSimple(salaryAmount)} berhasil dikreditkan (Minggu ${currentWeekOfTotal}/${maxWeeks})`,
      amount: salaryAmount,
      weekOfTotal: currentWeekOfTotal,
      maxWeeks,
      weeksRemaining: maxWeeks - currentWeekOfTotal,
    };
  });
}

/**
 * Process all eligible users for weekly salary (used by cron service)
 * Returns stats about processed users
 */
export async function processAllSalaryBonuses(): Promise<{
  processed: number;
  eligible: number;
  skipped: number;
  completed: number;
  errors: number;
  totalAmount: number;
  details: Array<{ userId: string; amount: number; weekOfTotal: number; message: string }>;
}> {
  const result = {
    processed: 0,
    eligible: 0,
    skipped: 0,
    completed: 0,
    errors: 0,
    totalAmount: 0,
    details: [] as Array<{ userId: string; amount: number; weekOfTotal: number; message: string }>,
  };

  // Get active salary config
  const config = await db.salaryConfig.findFirst({ where: { isActive: true } });
  if (!config) {
    console.log('[Salary Cron] No active salary config found. Skipping.');
    return result;
  }

  // Get all users who are not suspended and are verified
  const users = await db.user.findMany({
    where: {
      isSuspended: false,
      isVerified: true,
    },
    select: { id: true, userId: true, name: true },
  });

  console.log(`[Salary Cron] Checking ${users.length} users for salary eligibility...`);

  for (const user of users) {
    try {
      // Check if user has any referrals first (quick filter)
      const refCount = await getDirectRefCount(user.id);
      if (refCount < config.minDirectRefs) {
        result.skipped++;
        continue;
      }

      // Check weeks received
      const weeksReceived = await getSalaryWeeksReceived(user.id);
      if (weeksReceived >= config.maxWeeks) {
        result.completed++;
        continue;
      }

      // Try to credit salary
      const creditResult = await checkAndCreditSalaryBonus(user.id);
      result.processed++;

      if (creditResult.success) {
        result.eligible++;
        result.totalAmount += creditResult.amount || 0;
        result.details.push({
          userId: user.userId,
          amount: creditResult.amount || 0,
          weekOfTotal: creditResult.weekOfTotal || 0,
          message: creditResult.message,
        });
        console.log(`[Salary Cron] ✅ ${user.userId}: ${creditResult.message}`);
      } else {
        result.skipped++;
        console.log(`[Salary Cron] ⏭️ ${user.userId}: ${creditResult.message}`);
      }
    } catch (error: any) {
      result.errors++;
      console.error(`[Salary Cron] ❌ ${user.userId}: ${error.message}`);
    }
  }

  console.log(`[Salary Cron] Done. Processed: ${result.processed}, Eligible: ${result.eligible}, Skipped: ${result.skipped}, Completed(12w): ${result.completed}, Errors: ${result.errors}, Total: Rp${result.totalAmount.toLocaleString('id-ID')}`);
  return result;
}

/**
 * Get user's salary bonus eligibility information
 */
export async function getUserSalaryEligibility(userId: string): Promise<{
  directRefs: number;
  activeRefDeposits: number;
  groupOmzet: number;
  minDirectRefs: number;
  salaryRate: number;
  maxWeeks: number;
  weeksReceived: number;
  weeksRemaining: number;
  estimatedSalary: number;
  isEligible: boolean;
  isActive: boolean;
  refProgress: number;
  omzetProgress: number;
  isCompleted: boolean;
  requireActiveDeposit: boolean;
}> {
  // Get active salary config
  const config = await db.salaryConfig.findFirst({
    where: { isActive: true },
  });

  const isActive = !!config;
  const minDirectRefs = config?.minDirectRefs ?? 10;
  const salaryRate = config?.salaryRate ?? 2.5;
  const maxWeeks = config?.maxWeeks ?? 12;
  const requireActiveDeposit = config?.requireActiveDeposit ?? true;

  // Count direct referrals
  const directRefs = await getDirectRefCount(userId);

  // Count active deposit refs
  const activeRefDeposits = requireActiveDeposit
    ? await getActiveDepositRefCount(userId)
    : directRefs;

  // Calculate group omzet
  const groupOmzet = await calculateGroupOmzet(userId);

  // Weeks received
  const weeksReceived = await getSalaryWeeksReceived(userId);
  const weeksRemaining = Math.max(0, maxWeeks - weeksReceived);

  // Estimated salary
  const estimatedSalary = Math.floor(groupOmzet * (salaryRate / 100));

  // Check eligibility
  const effectiveRefs = requireActiveDeposit ? activeRefDeposits : directRefs;
  const meetsRefRequirement = effectiveRefs >= minDirectRefs;
  const isEligible = isActive && meetsRefRequirement && weeksReceived < maxWeeks && estimatedSalary > 0;
  const isCompleted = weeksReceived >= maxWeeks;

  const refProgress = Math.min((effectiveRefs / minDirectRefs) * 100, 100);

  return {
    directRefs,
    activeRefDeposits: effectiveRefs,
    groupOmzet,
    minDirectRefs,
    salaryRate,
    maxWeeks,
    weeksReceived,
    weeksRemaining,
    estimatedSalary,
    isEligible,
    isActive,
    refProgress,
    omzetProgress: 0, // Not used anymore with percentage-based
    isCompleted,
    requireActiveDeposit,
  };
}
