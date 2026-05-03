# Task: api-fixes - API Fixes Agent

## Task ID
api-fixes

## Summary
Fixed 5 admin API route issues across 3 files. Added missing GET/DELETE handlers and fixed DELETE body parsing.

## Changes Made

### 1. `/src/app/api/admin/banners/route.ts`
- **Added GET handler**: Returns all banners (including inactive) ordered by `order` asc, requires admin auth via `getAdminFromRequest`
- **Fixed DELETE handler**: Changed from reading `id` exclusively from `searchParams.get('id')` to reading from JSON body first (with searchParams fallback), matching the pattern used in the products DELETE handler

### 2. `/src/app/api/admin/live/route.ts`
- **Added DELETE handler**: Accepts `id` from JSON body (with query param fallback), verifies the live activity exists, deletes it, requires admin auth

### 3. `/src/app/api/admin/products/route.ts`
- **Added GET handler**: Returns ALL products including inactive/stopped ones (no `isActive`/`isStopped` filter), unlike the public `/api/products` route which only returns active products, requires admin auth

### 4. `/src/app/api/admin/stats/route.ts`
- **Verified OK**: Already returns the correct stats format matching `AdminDashboardPage`'s `DashboardStats` interface. No changes needed.

## Patterns Used
- All handlers use `getAdminFromRequest(request)` for admin authentication
- DELETE handlers try JSON body first, fall back to searchParams (consistent with existing products DELETE)
- Response format: `{ success: true/false, data/error: ... }`
- Error messages in Indonesian (Bahasa Indonesia) consistent with existing routes

## Lint Status
- ESLint passes clean with no errors
