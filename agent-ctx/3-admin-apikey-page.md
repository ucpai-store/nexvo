# Task 3 - Admin API Key Page Agent

## Task
Create the Admin API Key management page component for the NEXVO digital asset management platform.

## Work Completed

### 1. API Route: `/src/app/api/admin/api-keys/route.ts`
- Updated the existing route (created by Task 7 agent) to be compatible with the existing `api-key.ts` validation helper
- Uses `bcryptjs` for key hashing (consistent with `validateApiKey` in `/src/lib/api-key.ts`)
- Uses `generateApiKeyRaw()` from the existing helper
- **GET**: List all API keys (admin auth, hides keyHash, shows keyPrefix, ordered by createdAt desc)
- **POST**: Generate new API key (admin auth, bcryptjs 10 salt rounds, returns full raw key only once)
- **PUT**: Toggle API key active/inactive (admin auth, requires id and isActive)
- **DELETE**: Revoke/delete API key (admin auth, requires id in body)
- All methods log admin actions via `logAdminAction`

### 2. Component: `/src/components/nexvo/pages/AdminApiKeyPage.tsx`
- Full-featured API key management page with `'use client'` directive
- **List all API keys**: Glass cards showing name, keyPrefix (masked like `nxv_live_****...`), status badge (Aktif/Nonaktif), lastUsedAt, createdAt
- **Generate new API key**: Dialog with name input, generates key via POST to `/api/admin/api-keys`
- **Show full key once**: After generation, shows the raw key in a copyable field with:
  - Warning banner: "Kunci API ini hanya akan ditampilkan sekali"
  - Eye/EyeOff toggle to show/hide the full key
  - Copy to clipboard button with success feedback
  - "Saya Sudah Menyalin" button to dismiss
- **Toggle active/inactive**: Switch component on each key card, calls PUT endpoint
- **Delete/Revoke key**: Trash button opens AlertDialog confirmation before calling DELETE
- **Empty state**: Displayed when no API keys exist, with "Generate Key Pertama" CTA
- **Loading skeleton states**: Full skeleton UI while data loads
- **Error handling**: Toast notifications for all error cases
- **Animations**: framer-motion for page header and card list animations
- Uses design system: glass, glow-gold, gold-gradient, rounded-2xl, consistent spacing

### 3. Routing Updates
- **`/src/stores/app-store.ts`**: Added `'admin-api-keys'` to Page type union
- **`/src/app/page.tsx`**: 
  - Fixed duplicate import of AdminApiKeyPage
  - Added `'admin-api-keys': <AdminApiKeyPage />` to adminPages record
- **`/src/components/nexvo/AdminHeader.tsx`**: Updated API Keys nav item to use `'admin-api-keys'` page (was `'admin-api-key'`)

### 4. Lint & Build
- ESLint passes clean with no errors
- Prisma schema already in sync (ApiKey model existed)
