# Task ID: 3-a, 3-b, 3-c, 3-d
# Agent: referral-bonus-agent

## Summary
Fixed the referral and bonus system: implemented 1-referral limit, verified 5-level bonus chain, fixed critical double-crediting bug, and fixed matching profit calculation.

## Changes Made

### Task 3-a: 1 Direct Referral Limit
**File**: `/src/app/api/auth/register/route.ts`
- Added check: before allowing registration with a referral code, verify the referrer doesn't already have a level-1 direct referral
- If referrer already has 1+ direct referrals, return 400 error: "Kode referral sudah mencapai batas maksimal referensi langsung (1 orang)"
- Also refactored: removed redundant `db.user.findUnique` lookup (already found earlier), using `referrerId` variable directly

**File**: `/src/components/nexvo/pages/ReferralPage.tsx`
- Added Lock/Unlock icons import
- Added referral slot status indicator (shows whether the user's 1 referral slot is used or available)
- Shows "1/1" badge when slot is used, "0/1" when available
- Notice says: "Maksimal 1 referral langsung • Bonus tetap berlaku hingga Level 5"

**File**: `/src/lib/i18n.ts`
- Added 3 new i18n keys for all 3 languages (id, en, zh):
  - `oneReferralLimit`: "Maksimal 1 referral langsung" / "Maximum 1 direct referral" / "最多1个直接推荐"
  - `referralSlotUsed`: "Slot referral sudah terpakai" / "Referral slot used" / "推荐名额已使用"
  - `referralSlotAvailable`: "Slot referral tersedia" / "Referral slot available" / "推荐名额可用"

### Task 3-b: 5-Level Referral Bonuses Verified
**File**: `/src/lib/referral-bonus.ts` (no changes needed)
- Verified the `creditReferralBonuses` function correctly:
  - Finds all upline referrals via `referredId = userId`
  - Applies rates: Level 1 (10%), Level 2 (5%), Level 3 (4%), Level 4 (3%), Level 5 (2%)
  - Credits `profitBalance` correctly
  - Creates `BonusLog` entries for each level
  - Updates `Referral.bonus` incrementally
- Verified the registration route creates referral entries for all 5 levels correctly

### Task 3-c: Fixed Double-Crediting Bug (CRITICAL)
**File**: `/src/app/api/admin/deposits/route.ts`
- **Removed** `creditReferralBonuses` call from deposit approval (was causing double-crediting)
- Removed unused `import { creditReferralBonuses } from '@/lib/referral-bonus'`
- Added comment explaining why bonuses are NOT credited on deposit approval

**File**: `/src/app/api/bot/deposit/approve/route.ts`
- **Removed** `creditReferralBonuses` call from deposit approval (was causing double-crediting)
- Removed unused `import { creditReferralBonuses } from '@/lib/referral-bonus'`
- **Fixed bug**: Bot route was using `deposit.amount` instead of `deposit.netAmount` for crediting user balance. Now uses `netAmount` (amount minus fee) consistent with admin route.
- Added comment explaining why bonuses are NOT credited on deposit approval

**Why this matters**: Previously, when a user deposited 500K and then invested 500K, the upline would get sponsor bonuses TWICE (once on deposit approval, once on investment). Now bonuses are only triggered on investment and purchase, which is the correct behavior.

### Task 3-d: Fixed Matching Profit Calculation
**File**: `/src/lib/matching-bonus.ts`
- Fixed `getUserTotalProfit()`: changed from only counting `status: 'active'` investments/purchases to also including `status: 'completed'`
- Previously, when an investment completed, its profit would no longer be counted for matching profit calculations
- Now both active AND completed investments/purchases are counted, which correctly reflects total earned profit

## Lint Status
✅ Zero errors
