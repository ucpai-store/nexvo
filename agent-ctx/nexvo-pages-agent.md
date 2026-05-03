# Task: NEXVO Product Pages and Admin Panel

## Summary
Built all 13 page components for the NEXVO digital asset management platform:

### Public/Auth Pages
1. **ProductsPage.tsx** - Product listing with filter tabs (Semua/Emas/Perak/Berlian), glass card grid, quota progress bars, staggered animations
2. **ProductDetailPage.tsx** - Full product detail with banner, stats grid, quantity selector, total calculation, confirmation dialog, purchase API integration

### Admin Pages
3. **AdminDashboardPage.tsx** - Stats cards (Users, Deposits, Withdrawals, Purchases, Balance), pending deposit/withdrawal lists with approve/reject, quick action buttons
4. **AdminUsersPage.tsx** - User table with search, pagination, add/reduce saldo dialogs, suspend/unsuspend, mobile card layout
5. **AdminProductsPage.tsx** - Product card grid, add/edit form dialog with image upload, delete confirmation, active toggle
6. **AdminDepositsPage.tsx** - Filter tabs, deposit table with proof image viewer, approve/reject with note dialog
7. **AdminWithdrawalsPage.tsx** - Filter tabs, withdrawal table with bank details, approve/reject actions
8. **AdminAssetPage.tsx** - Purchase list with add profit dialog, status filters, summary stats
9. **AdminPaymentPage.tsx** - QRIS image upload/preview, auto payment toggle
10. **AdminAppPage.tsx** - APK upload, version number, download link settings
11. **AdminBannersPage.tsx** - Banner CRUD with image upload, preview dialog, active toggle, order management
12. **AdminSettingsPage.tsx** - System settings grouped by category, save individual or all, critical warnings
13. **AdminLivePage.tsx** - Live activity list, manual add form, random generate button, homepage preview panel

### Router Update
- Updated `page.tsx` to import and route all 13 new components
- Products/ProductDetail pages are accessible both public and authenticated
- All admin pages properly routed through admin layout

## Key Patterns Used
- All components are `'use client'`
- framer-motion for animations (stagger, slide-up, fade-in)
- shadcn/ui components (Table, Dialog, AlertDialog, Badge, Switch, Select, etc.)
- `useToast()` for notifications
- `formatRupiah()` for all currency display
- `navigate()` from app-store for page navigation
- Admin auth: `Authorization: Bearer ${adminToken}` headers
- Glass/gold design system classes throughout
- Responsive: mobile cards + desktop tables
- Loading skeletons, processing spinners, error handling
