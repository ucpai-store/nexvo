import { db } from '@/lib/db';

/**
 * Referral bonus rates per level
 * Level 1 (Direct/Sponsor): 10%
 * Level 2: 5%
 * Level 3: 4%
 * Level 4: 3%
 * Level 5: 2%
 */
const SPONSOR_BONUS_RATES: Record<number, number> = {
  1: 0.10, // 10%
  2: 0.05, // 5%
  3: 0.04, // 4%
  4: 0.03, // 3%
  5: 0.02, // 2%
};

/**
 * Credit referral bonuses to upline users when a user makes a deposit or purchase.
 * This should be called inside a Prisma transaction.
 *
 * @param tx - Prisma transaction client
 * @param userId - The user who made the deposit/purchase (internal DB id)
 * @param amount - The amount of the deposit/purchase
 * @param triggerType - What triggered the bonus: 'deposit' or 'purchase'
 */
export async function creditReferralBonuses(
  tx: Parameters<Parameters<typeof db.$transaction>[0]>[0],
  userId: string,
  amount: number,
  triggerType: 'deposit' | 'purchase' | 'investment',
): Promise<void> {
  // Find all upline referrals for this user (all levels where this user is the referred)
  const referrals = await tx.referral.findMany({
    where: { referredId: userId },
    orderBy: { level: 'asc' },
  });

  if (referrals.length === 0) return;

  // Get the user who triggered the bonus
  const triggerUser = await tx.user.findUnique({
    where: { id: userId },
    select: { name: true, userId: true },
  });

  const triggerUserName = triggerUser?.name || triggerUser?.userId || 'User';

  for (const referral of referrals) {
    const rate = SPONSOR_BONUS_RATES[referral.level];
    if (!rate) continue; // Skip levels beyond 5

    const bonusAmount = Math.floor(amount * rate); // Round down to avoid floating point issues

    if (bonusAmount <= 0) continue;

    // Determine bonus type
    const bonusType = referral.level === 1 ? 'sponsor' : 'level';

    // Credit bonus to the referrer's profitBalance
    await tx.user.update({
      where: { id: referral.referrerId },
      data: {
        profitBalance: { increment: bonusAmount },
      },
    });

    // Create a BonusLog entry
    await tx.bonusLog.create({
      data: {
        userId: referral.referrerId,
        fromUserId: userId,
        type: bonusType,
        level: referral.level,
        amount: bonusAmount,
        description: `Bonus ${bonusType} Level ${referral.level} dari ${triggerUserName} (${triggerType} ${formatRupiahSimple(amount)})`,
      },
    });

    // Update the referral entry with the bonus amount
    await tx.referral.update({
      where: { id: referral.id },
      data: {
        bonus: { increment: bonusAmount },
      },
    });
  }
}

/**
 * Simple Rupiah formatting without importing from auth.ts (to avoid circular deps)
 */
function formatRupiahSimple(amount: number): string {
  return 'Rp' + Math.floor(amount).toLocaleString('id-ID');
}
