---
Task ID: 1
Agent: Main Agent
Task: Fix AI chat widget, referral system, and transaction history

Work Log:
- Repositioned AI Chat Bubble to not overlap with bottom navigation bar on mobile
  - Moved floating button from `bottom-20` to `bottom-[4.5rem]` on mobile, `bottom-4` on desktop
  - Reduced button size from `w-14 h-14` to `w-12 h-12` on mobile
  - Moved chat window from `bottom-36` to `bottom-[5.5rem]` on mobile
  - Reduced chat window width from `w-[calc(100vw-2rem)]` to `w-[calc(100vw-1.5rem)]`
  - Reduced max height from `55vh/70vh` to `50vh/65vh`
  - Reduced message area height from `300px` to `200px` min on mobile

- Fixed referral system for multi-level support
  - Updated `/api/auth/register` to create referral entries for entire upline chain (levels 1-5)
  - Previously only created level 1 referral entry; now walks up the chain creating entries for all levels
  - Created `/lib/referral-bonus.ts` shared utility for crediting referral bonuses
  - Updated `/api/admin/deposits` to credit referral bonuses when deposit is approved
  - Updated `/api/bot/deposit/approve` to credit referral bonuses when deposit is approved via bot
  - Refactored `/api/products` to use shared `creditReferralBonuses` utility instead of inline code
  - Refactored `/api/investments` to use shared `creditReferralBonuses` utility instead of inline code
  - Added WhatsApp share button to ReferralPage
  - Bonus rates: Level 1 (Sponsor) 10%, Level 2 5%, Level 3 4%, Level 4 3%, Level 5 2%
  - Bonus type properly differentiated: 'sponsor' for level 1, 'level' for levels 2-5

- Optimized transaction history API
  - Removed N+1 query pattern for bonus fromUser names
  - Now batch-fetches fromUsers in a single query
  - Removed unnecessary `user` include on BonusLog query

- All lint checks pass with no errors
- Dev server is running correctly

Stage Summary:
- AI chat bubble now properly positioned above the bottom nav bar on mobile
- Referral system now creates multi-level entries on registration (5 levels deep)
- Referral bonuses are properly credited on deposit approval, product purchase, and investment
- Transaction history API optimized for better performance
- WhatsApp share button added to referral page
