---
Task ID: admin-system
Agent: Main
Task: Build Enhanced Admin Panel with Secure Login System

Work Log:
- Updated Prisma Admin model: added email, role, lastLogin, loginAttempts, lockedUntil fields
- Created AdminLog model for activity logging
- Created 4 new API routes: /admin/auth/change-password, /admin/auth/add-admin, /admin/auth/logs, /admin/auth/me
- Enhanced admin-login API with rate limiting (5 attempts, 15min lockout), email/username login, account lockout
- Updated auth.ts with logAdminAction function for admin activity logging
- Updated auth-store with email and role fields in Admin interface
- Built premium Admin Login page with lock warning, rate limit display, security notice
- Built Admin Dashboard with recharts activity charts (revenue + transaction activity)
- Built Admin Settings page with 3 tabs: Change Password, Admin List, Activity Logs
- Added admin route protection in page.tsx (redirect to login if no token)
- Updated AdminHeader with role badge and Keamanan nav item
- Seeded database with custom admin credentials: TKA1$NEK / gsnsakti@gmail.com / nexvo12$
- Reduced bcrypt rounds from 10 to 8 for better performance
- All tests pass: login with username ✅, login with email ✅, rate limiting ✅, admin me ✅

Stage Summary:
- Complete admin panel system with:
  - Separate admin login (username OR email + password)
  - Default credentials: TKA1$NEK / nexvo12$ (email: gsnsakti@gmail.com)
  - Rate limiting: 5 attempts, 15min lockout after failure
  - Role system: admin / super_admin
  - Password stored as bcrypt hash in database (not hardcoded)
  - Admin activity logging (login, password change, admin creation)
  - Change password feature
  - Add new admin (super_admin only)
  - Admin dashboard with charts
  - Route protection (redirect to login if no token)
