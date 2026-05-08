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
