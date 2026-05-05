---
Task ID: 1
Agent: Main Agent
Task: Fix all broken code, make all features functional, referral link sharing, product purchase redirect to payment, complete transaction history

Work Log:
- Created missing `/api/user/profile` route that auth store was trying to hydrate from (critical bug fix)
- Created unified `/api/transactions` API endpoint that returns all transaction types (deposit, withdraw, purchase, investment, bonus, profit) sorted by date with summary stats
- Added sponsor bonus distribution (5 levels deep: 10%/5%/4%/3%/2%) to product purchases (previously only investments had this)
- Updated product purchase API to return remaining balance and success message
- Rewrote ProductDetailPage: direct buy with balance if sufficient, otherwise redirect to deposit page. Added confirm dialog and success dialog
- Rewrote PaketPage: direct invest with balance if sufficient, otherwise redirect to deposit page. Added confirm dialog and success dialog with toast notifications
- Updated DepositPage: when used for product/investment purpose AND user has enough balance, shows "Bayar Langsung dari Saldo" button. Updated success messages to be context-aware
- Rewrote HistoryPage: complete transaction history with 6 tabs (Semua, Deposit, WD, Produk, Investasi, Bonus, Profit) and 6 summary cards showing totals for each type
- Updated UserDashboard: recent activity now shows all transaction types (deposit, withdraw, purchase, investment, bonus, profit) with appropriate icons and colors
- Updated getStatusConfig to handle 'active' and 'completed' statuses

Stage Summary:
- All critical bugs fixed (missing user profile API, auth hydration)
- Product purchase flow: If balance sufficient → direct buy, otherwise → deposit first
- Investment purchase flow: If balance sufficient → direct invest, otherwise → deposit first
- Deposit page now has "Bayar Langsung dari Saldo" option when balance is sufficient
- Referral bonus distribution now works for BOTH products and investments (5 levels deep)
- Complete transaction history showing all activity types
- Dashboard shows all recent activity types, not just deposits/withdrawals
- Referral link sharing was already implemented (?ref= parameter on register page + share button on ReferralPage)

---
Task ID: 2
Agent: Main Agent
Task: Fix AI feature alignment with homepage, fix all broken code, make features neat and proper

Work Log:
- Fixed AI Chat Bubble z-index: Changed chat window to z-[60] so it appears above the bottom nav and doesn't cover main content
- Fixed AppShell routing: Authenticated users' "Home" page now shows UserDashboard instead of landing page (HomePage). Unauthenticated users see the landing page when navigating to "home"
- Added ?ref= referral link support: page.tsx now detects ?ref= URL parameter and auto-navigates to register page with referral code pre-filled. URL is cleaned after processing.
- Updated RegisterPage: Now reads referral code from both pageData (from App navigation) and URL query params
- Fixed ProductDetailPage: Changed from useToast() hook to direct toast import for consistency
- Updated UserHeader: Changed "Home" nav label to "Dashboard" with LayoutDashboard icon for clarity. Added isActive support for both 'home' and 'dashboard' pages.
- Added Active Assets section to UserDashboard: Shows user's active investments with daily profit, total profit earned, and amounts. Fetches from /api/investments?status=active.
- Updated Quick Nav in dashboard: Added "Paket" (Package) button, changed to 5-column grid with better icon colors
- All lint checks pass cleanly

Stage Summary:
- AI chat bubble no longer covers/obscures the homepage content
- Authenticated users see Dashboard as their home, unauthenticated users see the landing page
- Referral links (?ref=CODE) now properly redirect to register page with pre-filled code
- ProductDetailPage toast import fixed
- Dashboard now shows Active Assets section with investment details
- Nav items properly labeled (Dashboard instead of Home for authenticated users)
- All features properly aligned and functional
