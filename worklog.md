---
Task ID: 1
Agent: Main
Task: Fix all NEXVO features - Home page, Email verification, Network/Solar, minimum deposit 100K

Work Log:
- Audited entire project state - AppShell, UserHeader, HomePage, DepositPage, NetworkPage, auth routes, email system
- Found that 'home' route was mapped to UserDashboard instead of HomePage (landing page with banners, about, products, etc.)
- Changed AppShell: 'home' → HomePage, 'dashboard' → UserDashboard
- Made 'home' route publicly accessible even when not logged in (landing page)
- Updated UserHeader navigation: added 'dashboard' as separate nav item, changed 'home' icon to Home icon
- Added nav.dashboard translation key to both id/en i18n
- Changed nav.home from 'Dashboard' to 'Beranda' (id) / 'Home' (en)
- Verified email verification system is fully working: register → send OTP email → OTP page → verify → login works
- Fixed test user (test@nexvo.id) to isVerified=true so they can log in
- Verified minimum deposit is 100K in both frontend (DepositPage line 244) and backend (deposit route line 24)
- Verified Network/Solar feature (Jaringan Matahari) exists and is accessible via navigation
- Added Footer component to HomePage
- Lint check passes, dev server running on port 3000

Stage Summary:
- Home page now shows the full landing page with banner carousel, about section, statistics, products, live activity, testimonials, CTA, and footer
- Dashboard is now a separate route accessible from navigation
- Email verification system is complete and working (register → email OTP → verify → login)
- Minimum deposit is 100K enforced in both frontend and backend
- Network/Solar (Jaringan Matahari) feature exists and is accessible
- Test user verified and can log in successfully
