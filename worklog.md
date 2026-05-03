---
Task ID: 1
Agent: Main Agent
Task: Replace website logo with user's transparent PNG image

Work Log:
- Copied user's transparent logo from `/home/z/my-project/upload/pasted_image_1777823279163.png` to `/home/z/my-project/public/logo.png`
- Updated database `site_logo` value from `/uploads/site-logo-1777823139444.png` to `/logo.png`
- Copied logo to standalone server public directory `.next/standalone/public/logo.png`
- Updated admin logo upload API (`/api/admin/logo/route.ts`) to save logos to `public/` directory instead of `uploads/` directory, ensuring both the dev and standalone public dirs get the file
- Removed problematic `/uploads/:path*` rewrite from `next.config.ts` (was causing server crashes)
- Fixed variable shadowing in `site-store.ts` (`logoPathToUrl` function parameter `path` shadowed Node's `path` module)
- Rebuilt the project with `next build` and copied static files to standalone directory
- Restarted server using `setsid` for process persistence
- Verified all endpoints working: Homepage 200, Logo 200, Site Settings API returns correct data

Stage Summary:
- Logo file: `public/logo.png` (233KB, 1280x853 PNG, transparent background)
- Database: `site_logo = /logo.png`
- Admin upload API: Now saves to `public/` directory (served as static file)
- Removed `/uploads/` rewrite from next.config.ts to prevent server crashes
- Server running on port 3000 via setsid + server.sh daemon loop
