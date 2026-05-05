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
