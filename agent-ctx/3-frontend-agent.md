# Task 3 - Frontend Agent: Create PaketPage.tsx

## Task
Create investment packages page (PaketPage.tsx) with premium dark theme and gold accents.

## Work Completed

### Files Created
- `/src/components/nexvo/pages/PaketPage.tsx` - Full investment packages page

### Files Modified
- `/src/stores/app-store.ts` - Added 'paket' to Page type union
- `/src/components/nexvo/AppShell.tsx` - Added PaketPage dynamic import and route mapping
- `/src/components/nexvo/UserHeader.tsx` - Added 'Paket' nav item with TrendingUp icon to desktop nav

### Features Implemented
1. **Hero Section**: "Paket Investasi" with gold gradient text, subtitle
2. **Package Cards**: Responsive grid (1/2/3 cols), glass-strong bg, gold border glow on hover, framer-motion stagger animation
3. **Package Details**: Name, amount in gold, daily profit (emerald), contract days (blue), "Modal Kembali" badge, total profit preview, "Invest Sekarang" button
4. **Solar Network SVG**: "Jaringan Matahari" visualization with center node, 5 level rings, radiating lines, level labels
5. **Bonus Section**: Three glass cards for Sponsor/Level/Reward bonuses with level breakdowns
6. **Investment Flow**: POST /api/investments with packageId, auth header, per-card loading state, success/error toast, hydrateUser() on success
7. **Error/Loading States**: Skeleton loading, error with retry button
8. **All text in Indonesian**

### Quality
- Lint passes clean
- Dev server running and responding (HTTP 200)
- Uses existing project patterns (glass-strong, gold-gradient, glow-gold, formatRupiah, useAuthStore, useAppStore)
