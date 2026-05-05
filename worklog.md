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
---
Task ID: 2
Agent: Main Agent
Task: Fix transaction history, create Asset page, ensure investments auto-save to assets with contract details

Work Log:
- Fixed transaction history API errors:
  - Empty `fromUserIds` array causing Prisma `in: []` error - added length check
  - Date serialization: explicitly convert Date objects to ISO strings before JSON response
- Created dedicated `/api/assets` API endpoint:
  - Combines investments and purchases into unified asset list
  - Returns full contract details: startDate, endDate, dailyProfit, totalProfitEarned, profitRate, contractDays, lastProfitDate, status
  - Supports `?status=` and `?type=` filters
  - Returns summary stats: totalAssets, activeCount, totalActiveAmount, totalDailyProfit, totalProfitEarned
- Created new `AssetPage.tsx` component:
  - Shows all user assets (investments + product purchases) in card grid
  - Each card displays: name, type, amount, daily profit, contract days, profit rate, total profit earned, start/end dates
  - Progress bar showing contract completion with days remaining
  - Estimated total return preview
  - Last profit date
  - Status badges (Aktif, Selesai, Dihentikan, Dibatalkan)
  - Tab filters: Semua, Investasi, Produk
  - Summary cards: Aset Aktif, Total Modal, Profit/Hari, Total Profit
  - "Invest Baru" button linking to Paket page
  - Empty state with CTA to invest
- Registered assets page in routing:
  - Added 'assets' to Page type in app-store.ts
  - Added AssetPage import and route in AppShell.tsx
  - Added "Aset" nav item to desktop nav (UserHeader)
  - Added "Aset" to mobile bottom nav (replaced "Paket")
  - Updated dashboard quick nav to include "Aset"
  - Dashboard "Aset Aktif" section now links to assets page with "Lihat Semua"
  - PaketPage success dialog now navigates to assets page instead of history
- Every investment already auto-saves to the Investment model via the investments API
  - The new assets API queries both Investment and Purchase models
  - Full contract details are returned including startDate, endDate, contractDays, dailyProfit, profitRate
- Lint passes with no errors

Stage Summary:
- Transaction history API fixed (empty array + date serialization bugs)
- New Asset page created with full contract details and progress tracking
- New /api/assets endpoint for unified asset data
- Navigation updated across desktop, mobile, and dashboard
- Investments automatically tracked as assets with complete contract info
