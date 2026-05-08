/**
 * NEXVO Cron Service
 * 
 * Runs scheduled tasks automatically:
 * - Weekly Salary Bonus: Every Monday at 00:00 WIB (Asia/Jakarta)
 * - Daily Investment Profit: Every day at 00:00 WIB
 * 
 * Uses Prisma directly to access the database.
 * Port: 3032
 */

import { PrismaClient } from '@prisma/client';

const PORT = 3032;
const WIB_OFFSET = 7; // UTC+7 for Asia/Jakarta

// Prisma client with absolute path
const db = new PrismaClient({
  datasources: {
    db: {
      url: `file:${process.cwd()}/../../db/custom.db`,
    },
  },
});

// ──────────── Time Helpers ────────────

function getWibNow(): Date {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utcMs + WIB_OFFSET * 3600000);
}

function getWeekInfo(date: Date): { weekNumber: number; year: number } {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)) + 1;
  return { weekNumber: Math.ceil(dayOfYear / 7), year: date.getFullYear() };
}

// ──────────── Salary Bonus Logic ────────────

async function getDirectRefCount(internalId: string): Promise<number> {
  return db.referral.count({ where: { referrerId: internalId, level: 1 } });
}

async function getActiveDepositRefCount(internalId: string): Promise<number> {
  const directRefs = await db.referral.findMany({
    where: { referrerId: internalId, level: 1 },
    select: { referredId: true },
  });
  if (directRefs.length === 0) return 0;
  const refIds = directRefs.map(r => r.referredId);
  const usersWithActiveInvestments = await db.investment.groupBy({
    by: ['userId'],
    where: { userId: { in: refIds }, status: 'active' },
    _count: true,
  });
  return usersWithActiveInvestments.length;
}

async function getAllDownlineIds(internalId: string, maxDepth: number = 5): Promise<string[]> {
  const allIds: string[] = [];
  const visited = new Set<string>();
  let currentLevelIds: string[] = [internalId];
  for (let depth = 0; depth < maxDepth; depth++) {
    const nextLevelIds: string[] = [];
    const referrals = await db.referral.findMany({
      where: { referrerId: { in: currentLevelIds }, level: 1 },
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

async function calculateGroupOmzet(internalId: string): Promise<number> {
  const ownInvestment = await db.investment.aggregate({
    where: { userId: internalId, status: 'active' },
    _sum: { amount: true },
  });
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

async function processAllSalaryBonuses(): Promise<{
  processed: number;
  eligible: number;
  skipped: number;
  completed: number;
  errors: number;
  totalAmount: number;
}> {
  const result = { processed: 0, eligible: 0, skipped: 0, completed: 0, errors: 0, totalAmount: 0 };

  const config = await db.salaryConfig.findFirst({ where: { isActive: true } });
  if (!config) {
    console.log('[Salary Cron] No active salary config. Skipping.');
    return result;
  }

  const { weekNumber, year } = getWeekInfo(getWibNow());

  const users = await db.user.findMany({
    where: { isSuspended: false, isVerified: true },
    select: { id: true, userId: true },
  });

  console.log(`[Salary Cron] Week ${weekNumber}/${year} — Checking ${users.length} users...`);

  for (const user of users) {
    try {
      // Quick filter: check ref count first
      const refCount = await getDirectRefCount(user.id);
      if (refCount < config.minDirectRefs) {
        result.skipped++;
        continue;
      }

      // Check if already received salary for 12+ weeks
      const weeksReceived = await db.salaryBonus.count({ where: { userId: user.id, status: 'paid' } });
      if (weeksReceived >= config.maxWeeks) {
        result.completed++;
        continue;
      }

      // Check if already claimed this week
      const existing = await db.salaryBonus.findUnique({
        where: { userId_weekNumber_year: { userId: user.id, weekNumber, year } },
      });
      if (existing) {
        result.skipped++;
        continue;
      }

      // Check active deposit refs
      const effectiveRefs = config.requireActiveDeposit
        ? await getActiveDepositRefCount(user.id)
        : refCount;

      if (effectiveRefs < config.minDirectRefs) {
        result.skipped++;
        continue;
      }

      // Calculate salary
      const groupOmzet = await calculateGroupOmzet(user.id);
      const salaryAmount = Math.floor(groupOmzet * (config.salaryRate / 100));

      if (salaryAmount <= 0) {
        result.skipped++;
        continue;
      }

      const currentWeekOfTotal = weeksReceived + 1;

      // Credit in transaction
      await db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: {
            profitBalance: { increment: salaryAmount },
            totalProfit: { increment: salaryAmount },
          },
        });

        await tx.salaryBonus.create({
          data: {
            userId: user.id,
            weekNumber,
            year,
            weekOfTotal: currentWeekOfTotal,
            amount: salaryAmount,
            baseOmzet: groupOmzet,
            salaryRate: config.salaryRate,
            activeRefDeposits: effectiveRefs,
            directRefs: refCount,
            groupOmzet,
            status: 'paid',
          },
        });

        await tx.bonusLog.create({
          data: {
            userId: user.id,
            fromUserId: user.id,
            type: 'salary',
            level: 0,
            amount: salaryAmount,
            description: `Gaji mingguan otomatis Minggu ${weekNumber}/${year} (${currentWeekOfTotal}/${config.maxWeeks}) - ${effectiveRefs} referral aktif, omzet Rp${Math.floor(groupOmzet).toLocaleString('id-ID')}, rate ${config.salaryRate}%`,
          },
        });
      });

      result.eligible++;
      result.totalAmount += salaryAmount;
      result.processed++;
      console.log(`[Salary Cron] ✅ ${user.userId}: Rp${salaryAmount.toLocaleString('id-ID')} (Week ${currentWeekOfTotal}/${config.maxWeeks})`);
    } catch (error: any) {
      result.errors++;
      console.error(`[Salary Cron] ❌ ${user.userId}: ${error.message}`);
    }
  }

  console.log(`[Salary Cron] Done. Eligible: ${result.eligible}, Total: Rp${result.totalAmount.toLocaleString('id-ID')}, Skipped: ${result.skipped}, Completed: ${result.completed}, Errors: ${result.errors}`);
  return result;
}

// ──────────── Daily Investment Profit Logic ────────────

async function processDailyInvestmentProfits(): Promise<{
  processed: number;
  totalProfit: number;
  errors: number;
}> {
  const result = { processed: 0, totalProfit: 0, errors: 0 };

  const now = getWibNow();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Get all active investments
  const investments = await db.investment.findMany({
    where: { status: 'active' },
    include: { package: true },
  });

  console.log(`[Profit Cron] Processing ${investments.length} active investments...`);

  for (const inv of investments) {
    try {
      // Check if already credited today
      if (inv.lastProfitDate) {
        const lastDate = new Date(inv.lastProfitDate);
        if (lastDate.getFullYear() === today.getFullYear() &&
            lastDate.getMonth() === today.getMonth() &&
            lastDate.getDate() === today.getDate()) {
          continue; // Already credited today
        }
      }

      // Check if investment has ended
      if (inv.endDate) {
        const endDate = new Date(inv.endDate);
        if (now >= endDate) {
          // Mark as completed
          await db.investment.update({
            where: { id: inv.id },
            data: { status: 'completed' },
          });
          continue;
        }
      }

      // Credit daily profit
      const dailyProfit = inv.dailyProfit;

      await db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: inv.userId },
          data: {
            profitBalance: { increment: dailyProfit },
            totalProfit: { increment: dailyProfit },
          },
        });

        await tx.investment.update({
          where: { id: inv.id },
          data: {
            totalProfitEarned: { increment: dailyProfit },
            lastProfitDate: now,
          },
        });

        // Find the purchase for this investment (if any) to create profit log
        const purchase = await tx.purchase.findFirst({
          where: { userId: inv.userId, status: 'active' },
          orderBy: { createdAt: 'desc' },
        });

        if (purchase) {
          await tx.profitLog.create({
            data: {
              purchaseId: purchase.id,
              userId: inv.userId,
              amount: dailyProfit,
            },
          });
        }

        await tx.bonusLog.create({
          data: {
            userId: inv.userId,
            fromUserId: inv.userId,
            type: 'reward',
            level: 0,
            amount: dailyProfit,
            description: `Profit harian investasi Rp${Math.floor(inv.amount).toLocaleString('id-ID')} — Rp${Math.floor(dailyProfit).toLocaleString('id-ID')}`,
          },
        });
      });

      result.processed++;
      result.totalProfit += dailyProfit;
    } catch (error: any) {
      result.errors++;
      console.error(`[Profit Cron] ❌ Investment ${inv.id}: ${error.message}`);
    }
  }

  console.log(`[Profit Cron] Done. Processed: ${result.processed}, Total Profit: Rp${result.totalProfit.toLocaleString('id-ID')}, Errors: ${result.errors}`);
  return result;
}

// ──────────── Matching Bonus Processing ────────────

async function processMatchingBonuses(): Promise<{
  processed: number;
  totalAmount: number;
  errors: number;
}> {
  const result = { processed: 0, totalAmount: 0, errors: 0 };

  const matchingConfig = await db.matchingConfig.findFirst({ where: { isActive: true } });
  if (!matchingConfig) {
    console.log('[Matching Cron] No active matching config. Skipping.');
    return result;
  }

  // Get all users with at least one downline
  const usersWithReferrals = await db.referral.findMany({
    where: { level: 1 },
    select: { referrerId: true },
    distinct: ['referrerId'],
  });

  console.log(`[Matching Cron] Checking ${usersWithReferrals.length} users for matching bonus...`);

  const rates = [
    matchingConfig.level1,
    matchingConfig.level2,
    matchingConfig.level3,
    matchingConfig.level4,
    matchingConfig.level5,
  ];

  for (const { referrerId } of usersWithReferrals) {
    try {
      let totalBonus = 0;

      for (let level = 1; level <= 5; level++) {
        const rate = rates[level - 1];
        if (!rate || rate <= 0) continue;

        // Get downline at this level
        const downlineAtLevel = await db.referral.findMany({
          where: { referrerId, level },
          select: { referredId: true },
        });

        if (downlineAtLevel.length === 0) continue;

        const downlineIds = downlineAtLevel.map(d => d.referredId);

        // Sum their total profit
        const downlineProfit = await db.investment.aggregate({
          where: { userId: { in: downlineIds }, status: 'active' },
          _sum: { dailyProfit: true },
        });

        const omzet = downlineProfit._sum.dailyProfit || 0;
        const bonus = Math.floor(omzet * (rate / 100));

        if (bonus > 0) {
          totalBonus += bonus;

          await db.$transaction(async (tx) => {
            await tx.user.update({
              where: { id: referrerId },
              data: {
                profitBalance: { increment: bonus },
                totalProfit: { increment: bonus },
              },
            });

            await tx.matchingBonus.create({
              data: {
                userId: referrerId,
                leftOmzet: omzet,
                rightOmzet: 0,
                matchedOmzet: omzet,
                level,
                rate,
                amount: bonus,
                status: 'paid',
              },
            });

            await tx.bonusLog.create({
              data: {
                userId: referrerId,
                fromUserId: referrerId,
                type: 'matching',
                level,
                amount: bonus,
                description: `Matching bonus Level ${level} (${rate}%) — Rp${bonus.toLocaleString('id-ID')}`,
              },
            });
          });
        }
      }

      if (totalBonus > 0) {
        result.processed++;
        result.totalAmount += totalBonus;
      }
    } catch (error: any) {
      result.errors++;
      console.error(`[Matching Cron] ❌ User ${referrerId}: ${error.message}`);
    }
  }

  console.log(`[Matching Cron] Done. Processed: ${result.processed}, Total: Rp${result.totalAmount.toLocaleString('id-ID')}, Errors: ${result.errors}`);
  return result;
}

// ──────────── Cron Scheduler ────────────

let lastSalaryRunDate = '';
let lastProfitRunDate = '';
let lastMatchingRunDate = '';

function checkAndRunCrons() {
  const wibNow = getWibNow();
  const dayOfWeek = wibNow.getDay(); // 0=Sun, 1=Mon
  const hour = wibNow.getHours();
  const minute = wibNow.getMinutes();
  const dateStr = `${wibNow.getFullYear()}-${wibNow.getMonth()}-${wibNow.getDate()}`;

  // Daily profit: Every day at 00:00 WIB
  if (hour === 0 && minute === 0 && lastProfitRunDate !== dateStr) {
    lastProfitRunDate = dateStr;
    console.log(`\n[CRON] 🌅 Running daily investment profit distribution...`);
    processDailyInvestmentProfits().catch(console.error);
  }

  // Weekly salary: Every Monday at 00:00 WIB
  if (dayOfWeek === 1 && hour === 0 && minute === 0 && lastSalaryRunDate !== dateStr) {
    lastSalaryRunDate = dateStr;
    console.log(`\n[CRON] 💰 Running weekly salary bonus distribution...`);
    processAllSalaryBonuses().catch(console.error);
  }

  // Daily matching bonus: Every day at 00:05 WIB
  if (hour === 0 && minute === 5 && lastMatchingRunDate !== dateStr) {
    lastMatchingRunDate = dateStr;
    console.log(`\n[CRON] 🔄 Running daily matching bonus distribution...`);
    processMatchingBonuses().catch(console.error);
  }
}

// ──────────── HTTP API (for manual triggers & status) ────────────

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Health check
    if (url.pathname === '/') {
      return Response.json({
        service: 'NEXVO Cron Service',
        status: 'running',
        wibTime: getWibNow().toISOString(),
        lastSalaryRun: lastSalaryRunDate || 'never',
        lastProfitRun: lastProfitRunDate || 'never',
        lastMatchingRun: lastMatchingRunDate || 'never',
      }, { headers: corsHeaders });
    }

    // Manual trigger: Salary bonus
    if (url.pathname === '/api/trigger/salary' && req.method === 'POST') {
      console.log('\n[CRON] 📌 Manual trigger: Salary bonus');
      const result = await processAllSalaryBonuses();
      return Response.json({ success: true, data: result }, { headers: corsHeaders });
    }

    // Manual trigger: Daily profit
    if (url.pathname === '/api/trigger/profit' && req.method === 'POST') {
      console.log('\n[CRON] 📌 Manual trigger: Daily profit');
      const result = await processDailyInvestmentProfits();
      return Response.json({ success: true, data: result }, { headers: corsHeaders });
    }

    // Manual trigger: Matching bonus
    if (url.pathname === '/api/trigger/matching' && req.method === 'POST') {
      console.log('\n[CRON] 📌 Manual trigger: Matching bonus');
      const result = await processMatchingBonuses();
      return Response.json({ success: true, data: result }, { headers: corsHeaders });
    }

    // Status endpoint
    if (url.pathname === '/api/status') {
      return Response.json({
        wibTime: getWibNow().toISOString(),
        dayOfWeek: getWibNow().getDay(),
        lastSalaryRun: lastSalaryRunDate || 'never',
        lastProfitRun: lastProfitRunDate || 'never',
        lastMatchingRun: lastMatchingRunDate || 'never',
      }, { headers: corsHeaders });
    }

    return Response.json({ error: 'Not found' }, { status: 404, headers: corsHeaders });
  },
});

// ──────────── Start ────────────

console.log(`[Cron Service] 🚀 Running on port ${PORT}`);
console.log(`[Cron Service] WIB Time: ${getWibNow().toISOString()}`);
console.log(`[Cron Service] Schedules:`);
console.log(`  - Daily Profit: 00:00 WIB every day`);
console.log(`  - Weekly Salary: 00:00 WIB every Monday`);
console.log(`  - Matching Bonus: 00:05 WIB every day`);

// Check every 30 seconds for cron triggers
setInterval(checkAndRunCrons, 30000);
checkAndRunCrons(); // Initial check
