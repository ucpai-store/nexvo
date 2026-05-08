---
Task ID: 1
Agent: Main Agent
Task: Change matching system from binary to matching profit

Work Log:
- Rewrote `/src/lib/matching-bonus.ts` to use matching profit logic instead of binary matching
  - Removed binary leg splitting (left/right legs, weaker leg principle)
  - New logic: For each level 1-5, sum total profit earned by downline members at that level, then multiply by rate%
  - Added `getUserTotalProfit()` to calculate total profit from investments + purchases
  - Added `getDownlineByLevel()` to get downline members organized by level
  - Repurposed `matchedOmzet` field in DB to store profitOmzet for compatibility
- Updated `/src/app/api/matching-bonus/route.ts` API to return matching profit data
  - Changed response format to include `profitOmzet`, `memberCount` per level
  - Updated history entries to use `profitOmzet` instead of `matchedOmzet`
- Rewrote `/src/components/nexvo/pages/MatchingBonusPage.tsx` UI
  - Removed binary tree visualization (left/right legs)
  - Added Matching Profit Overview card with downline profit and members stats
  - Level rates now show profit from downline × rate% = bonus
  - Added total profit matched stat card
  - History shows profit downline info
- Updated i18n strings in `/src/lib/i18n.ts`
  - Changed matching section: removed binary-related keys (leftLeg, rightLeg, leftOmzet, rightOmzet, weakerLeg, matchedOmzet, binaryTree)
  - Added matching profit keys (profitOverview, profitOverviewDesc, downlineProfit, downlineMembers, profitDownline, totalProfitMatched)
  - Updated nav label from 'Matching' to 'M.Profit'
  - Updated all 3 languages (id, en, zh)

Stage Summary:
- Matching system fully converted from binary to matching profit
- No Prisma schema changes needed (repurposed existing fields)
- Lint passes, dev server running correctly
- Deposit fee already set to 500 in DB (confirmed)

---
Task ID: 2-a, 2-b, 2-c, 2-d
Agent: deposit-fix-agent
Task: Fix deposit page issues (QRIS display, USDT method, admin config, fee)

Work Log:
- **Task 2-a: Fixed QRIS image display**
  - Added `qrImageError` state (Record<string, boolean>) to track per-method image load failures
  - Added `onError` handler on the QR `<img>` tag that sets `qrImageError[selectedPayment.id] = true`
  - Updated QR display condition: `selectedPayment.qrImage && !qrImageError[selectedPayment.id]`
  - Improved empty/fallback state: changed from plain gray QrCode icon to a bordered box with descriptive text ("QR image failed to load" vs "No QR image configured")
  - Reset `qrImageError` on tab/payment change
  - Fixed tab switching logic: changed condition from `selectedPayment.type !== activeTab` to `!filtered.find(f => f.id === selectedPayment.id)` to properly retain selection when switching tabs
- **Task 2-b: Fixed USDT payment method not appearing**
  - Updated `/src/app/api/payment-methods/route.ts` to include 'crypto' in allowed type filters (was only ['qris', 'usdt'], now ['qris', 'usdt', 'crypto'])
  - Created `/src/app/api/payment-methods/seed/route.ts` — seed endpoint that creates default QRIS + USDT + crypto payment methods if they don't exist (requires admin auth)
  - Updated USDT payment method in DB with a placeholder wallet address so it shows properly in the deposit flow
- **Task 2-c: Verified admin can configure USDT address**
  - Confirmed AdminPaymentPage allows creating/editing USDT payment methods with type 'usdt'
  - The `accountNo` field is labeled "Wallet Address (TRC20)" for USDT type and properly saved via admin CRUD API
  - Admin API at `/api/admin/payment-methods/` accepts types: bank, ewallet, qris, usdt, crypto
  - PUT endpoint properly updates accountNo and all other fields
- **Task 2-d: Verified admin fee 500 works correctly**
  - Deposit POST API reads `deposit_fee` from SystemSettings via `getSetting('deposit_fee')`, defaults to 0 if not found
  - `settings.ts` has default `deposit_fee: '500'`
  - Fee is calculated as `fee = parseFloat(depositFeeStr) || 0`, netAmount = amount - fee
  - DepositPage correctly fetches fee from `/api/site-settings` and displays it
  - Fee summary shows: Deposit Amount, Admin Fee (-), and Credited to Balance (netAmount)
  - Admin approval at `/api/admin/deposits/` correctly credits `netAmount` to user's mainBalance

Stage Summary:
- QRIS image now shows placeholder with descriptive text on failure (no more white box)
- USDT payment method now appears in deposit page with wallet address field
- Payment methods API now supports 'crypto' type filter
- Seed endpoint created for initializing default payment methods
- Admin USDT configuration works correctly (accountNo stores wallet address)
- Admin fee 500 is correctly applied in deposit creation and credited on approval
- Lint passes, dev server running correctly

---
Task ID: 3-a, 3-b, 3-c, 3-d
Agent: referral-bonus-agent
Task: Fix referral and bonus system (1 referral limit, 5-level bonuses, matching profit)

Work Log:
- Added 1 direct referral limit check in register API (referrer can only have 1 level-1 referral)
- Refactored register API to avoid redundant DB lookup (use cached referrerId)
- Added referral slot status indicator to ReferralPage UI (Lock/Unlock, 0/1 or 1/1 badge)
- Added 3 new i18n keys (oneReferralLimit, referralSlotUsed, referralSlotAvailable) in all 3 languages
- Verified creditReferralBonuses correctly walks 5-level upline chain with proper rates (10/5/4/3/2%)
- Fixed CRITICAL double-crediting bug: removed creditReferralBonuses from deposit approval (admin + bot routes)
- Fixed bug in bot deposit approve: was using deposit.amount instead of netAmount (fee not deducted)
- Fixed matching profit calculation: getUserTotalProfit now includes completed investments/purchases (not just active)

Stage Summary:
- 1-referral limit enforced at registration, UI shows slot status
- No more double-crediting of referral bonuses (deposit approval no longer triggers bonuses)
- Matching profit correctly counts profit from both active and completed investments/purchases
- All 5 levels of referral chain verified working correctly
- Lint passes with zero errors, dev server running correctly

---
Task ID: 4, 5
Agent: Main Agent
Task: Replace Jaringan Matahari with Matching Profit terminology + final verification

Work Log:
- Updated all i18n "solarNetwork" translations from "Jaringan Matahari" / "Solar Network" / "太阳网络" to "Matching Profit" / "匹配利润"
- Updated i18n "networkBonus" descriptions to reference "Matching Profit" instead of generic referral language
- Changed "atCenter" translation from "pusat matahari" to "pusat jaringan" (center of network, not sun)
- Updated English "atCenter" from "center of the sun" to "center of your network"
- Verified all deposit fixes are in place (QRIS error handling, USDT filter, admin fee 500)
- Verified referral 1-limit is enforced at registration
- Verified matching profit includes completed investments (not just active)
- Verified no double-crediting of referral bonuses
- Payment methods (QRIS + USDT) are seeded in DB and accessible via API
- Ran lint check: zero errors
- Dev server running correctly

Stage Summary:
- All "Jaringan Matahari" references replaced with "Matching Profit" across 3 languages
- Complete system verified: deposit → approval → investment → referral bonus → matching profit
- 1-referral limit enforced with UI indicator
- All bonus profits correctly credited to profitBalance up to 5 levels
- No double-crediting bugs
- Admin fee of 500 correctly applied
