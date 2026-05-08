# Task 2-a, 2-b, 2-c, 2-d - Deposit Fix Agent Work Record

## Summary
Fixed deposit page issues: QRIS image display, USDT payment method, admin configuration, and fee handling.

## Files Modified
1. **`/src/components/nexvo/pages/DepositPage.tsx`**
   - Added `qrImageError` state for tracking per-method image load failures
   - Added `onError` handler on QR `<img>` tag
   - Improved empty/fallback state with descriptive text
   - Reset `qrImageError` on tab/payment change
   - Fixed tab switching logic for proper payment selection retention

2. **`/src/app/api/payment-methods/route.ts`**
   - Added 'crypto' to allowed type filters (was only ['qris', 'usdt'])

3. **`/src/app/api/payment-methods/seed/route.ts`** (NEW)
   - Created seed endpoint for default payment methods (QRIS, USDT, crypto)
   - Requires admin authentication

## Files Verified (No Changes Needed)
- `/src/app/api/admin/payment-methods/route.ts` - Admin CRUD works for USDT type
- `/src/app/api/admin/payment-methods/[id]/route.ts` - PUT handles accountNo properly
- `/src/app/api/admin/deposits/route.ts` - Approval credits netAmount correctly
- `/src/app/api/deposit/route.ts` - Fee calculation correct
- `/src/app/api/site-settings/route.ts` - Returns deposit_fee correctly
- `/src/lib/settings.ts` - Default deposit_fee is '500'
- `/src/lib/file-url.ts` - File URL resolution works correctly
- `/src/components/nexvo/pages/AdminPaymentPage.tsx` - USDT config works

## Database Changes
- Updated USDT payment method accountNo from "" to "TRX_PLACEHOLDER_WALLET_ADDRESS"

## Lint & Dev Server
- Lint passes cleanly
- Dev server running without errors
