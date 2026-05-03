# Task 7 - Backend Developer: API Key Management & Bot API Endpoints

## Summary
Created all backend routes for API key management and bot API endpoints for the NEXVO digital asset management platform.

## Files Created

1. **`/src/lib/api-key.ts`** - API key validation helper
   - `validateApiKey(key)`: Validates API key against all active hashed keys using bcrypt compare, updates lastUsedAt on match
   - `generateApiKeyRaw()`: Generates `nxv_live_` + 32 random hex chars

2. **`/src/app/api/admin/api-keys/route.ts`** - Admin API key CRUD
   - GET: List all API keys (admin auth, hides keyHash, shows keyPrefix)
   - POST: Generate new API key (admin auth, bcryptjs 10 salt rounds, returns full key only on creation)
   - PUT: Toggle API key active status (admin auth, requires id + isActive boolean)
   - DELETE: Revoke/delete API key (admin auth, requires id in body)

3. **`/src/app/api/admin/api-keys/[id]/route.ts`** - Delete API key by ID param
   - DELETE: Delete specific API key by ID (admin auth required)

4. **`/src/app/api/bot/send-otp/route.ts`** - Bot OTP endpoint
   - POST: Send OTP (X-API-Key header, validates API key, generates 6-digit OTP, stores on user with 5-min expiry)

5. **`/src/app/api/bot/deposit/route.ts`** - Bot deposit endpoint
   - POST: Bot deposit (X-API-Key header, finds user by whatsapp, creates pending deposit, creates live activity)

6. **`/src/app/api/bot/withdraw/route.ts`** - Bot withdraw endpoint
   - POST: Bot withdraw (X-API-Key header, finds user, validates balance, calculates fee from system settings with 10% default, creates pending withdrawal)

## Key Design Decisions
- All admin routes use `getAdminFromRequest()` for authentication
- All bot routes use `X-API-Key` header with `validateApiKey()` for authentication
- Consistent error response format: `{ success: false, message: "..." }`
- Consistent success response format: `{ success: true, data: {...} }`
- keyHash is never exposed in any response
- bcryptjs (NOT bcrypt) is used for all hashing
- Withdrawal fee rate reads from SystemSettings (`withdrawalFeeRate` key) with 10% default fallback
- ESLint passes clean
