# NEXVO - Hostinger Node.js Deployment Guide

Complete step-by-step guide to deploy the NEXVO application on Hostinger shared hosting with Node.js support.

---

## Table of Contents

1. [Pre-deployment Checklist](#1-pre-deployment-checklist)
2. [Hostinger Setup](#2-hostinger-setup)
3. [Environment Variables](#3-environment-variables)
4. [Build Process](#4-build-process)
5. [Database Setup](#5-database-setup)
6. [Cron Jobs Setup](#6-cron-jobs-setup)
7. [Troubleshooting](#7-troubleshooting)

---

## 1. Pre-deployment Checklist

Before deploying, make sure you have completed the following:

- [ ] **Push code to GitHub** — All latest changes must be committed and pushed
- [ ] **Verify `.npmrc` is in the repo** — This file must contain `legacy-peer-deps=true` to avoid npm install failures on Hostinger
- [ ] **Verify `next.config.ts` has `output: "standalone"`** — This is required for the standalone build that Hostinger runs
- [ ] **Verify `app.js` exists in the project root** — This is the Passenger entry point
- [ ] **Test the build locally** — Run `npm run build` locally to ensure there are no build errors

### Files that MUST be in the repository:
```
.npmrc          → legacy-peer-deps=true
app.js          → Passenger entry point
next.config.ts  → output: "standalone"
```

---

## 2. Hostinger Setup

### Step 2.1: Access Node.js Settings

1. Log in to **hPanel** at [hpanel.hostinger.com](https://hpanel.hostinger.com)
2. Go to **Websites** → **Manage** your domain (nexvo.id)
3. Click on **Node.js** in the left sidebar

### Step 2.2: Create Node.js Application

1. Click **Create Application**
2. Configure the following settings:

| Setting | Value |
|---------|-------|
| **Node.js Version** | 18.x or 20.x (recommended: 20.x) |
| **Application Mode** | Production |
| **Application Root** | `domains/nexvo.id/public_html` (or your project directory) |
| **Application Startup File** | `app.js` |
| **Environment Variables** | (see Section 3 below) |

3. Click **Create**

### Step 2.3: Deploy Code

1. **Option A: Git Clone** (recommended)
   - SSH into your Hostinger account
   - Navigate to the application root directory
   - Clone your repository: `git clone https://github.com/your-repo/nexvo.git .`

2. **Option B: File Manager / FTP**
   - Upload all project files via Hostinger File Manager or FTP
   - Make sure hidden files like `.npmrc` and `.env` are included

---

## 3. Environment Variables

### Step 3.1: Set Variables in Hostinger

In the Node.js application settings, add the following environment variables:

| Variable | Value | Notes |
|----------|-------|-------|
| `DATABASE_URL` | `file:./db/custom.db` | Use relative path for Hostinger, or absolute: `file:/home/u123456789/domains/nexvo.id/public_html/db/custom.db` |
| `JWT_SECRET` | `nexvo-secret-key-2024-production` | Change this to a strong random string in production |
| `CRON_SECRET` | `nexvo-cron-secret-2024` | Used to secure cron job endpoints |
| `SMTP_HOST` | `smtp.hostinger.com` | Hostinger's SMTP server |
| `SMTP_PORT` | `465` | SSL port |
| `SMTP_SECURE` | `true` | Use SSL |
| `SMTP_USER` | `adminnexvo@nexvo.id` | Your Hostinger email account |
| `SMTP_PASS` | `3R#~tv=7D` | Email password (must be quoted if it contains special chars) |
| `SMTP_FROM_EMAIL` | `adminnexvo@nexvo.id` | Sender email |
| `SMTP_FROM_NAME` | `NEXVO` | Sender name |

### Step 3.2: DATABASE_URL Path

The `DATABASE_URL` is critical. On Hostinger, you have two options:

**Option A: Relative Path (Recommended)**
```
DATABASE_URL=file:./db/custom.db
```
This works when running from the `.next/standalone` directory.

**Option B: Absolute Path**
```
DATABASE_URL=file:/home/u123456789/domains/nexvo.id/public_html/db/custom.db
```
Replace `u123456789` with your actual Hostinger username. Find it by running `pwd` in SSH.

> ⚠️ **Important**: The database file must exist and be writable. Check file permissions.

---

## 4. Build Process

### Step 4.1: Install Dependencies

SSH into your Hostinger account and navigate to the project directory:

```bash
cd ~/domains/nexvo.id/public_html
npm install
```

> If `npm install` fails, make sure `.npmrc` contains `legacy-peer-deps=true`.

### Step 4.2: Run the Build

```bash
npm run build
```

This command does the following automatically:
1. `prisma generate` — Generates the Prisma client
2. `next build` — Builds the Next.js application in standalone mode
3. Copies `.next/static` to `.next/standalone/.next/`
4. Copies `public` to `.next/standalone/`
5. Copies `prisma` to `.next/standalone/`
6. Copies `db` to `.next/standalone/`
7. Copies `.env` to `.next/standalone/`
8. Copies `app.js` to `.next/standalone/`
9. Copies `.npmrc` to `.next/standalone/`

### Step 4.3: Verify Build Output

Check that the standalone directory was created:

```bash
ls -la .next/standalone/
```

You should see:
- `app.js` — The Passenger entry point
- `server.js` — The Next.js standalone server
- `.next/` — The built application
- `public/` — Static assets
- `prisma/` — Database schema
- `db/` — Database directory
- `.env` — Environment variables
- `.npmrc` — npm configuration

### Step 4.4: Restart the Application

After building, restart the Node.js application in hPanel:
1. Go to **Node.js** settings
2. Click **Restart** next to your application

Or via SSH:
```bash
pkill -f "node app.js" && npm run start
```

---

## 5. Database Setup

### Step 5.1: Create Database Tables

After the first deployment, create the database tables:

```bash
cd ~/domains/nexvo.id/public_html
npx prisma db push
```

### Step 5.2: Seed Initial Data

If you have a seed endpoint, trigger it:

```bash
curl -X POST https://nexvo.id/api/seed
```

Or manually create the admin user and settings through the application UI.

### Step 5.3: Verify Database

```bash
cd ~/domains/nexvo.id/public_html
npx prisma studio
```

This opens Prisma Studio where you can visually inspect your database.

> ⚠️ **Note**: `prisma studio` requires a port to be open. On Hostinger, it may be easier to check the database using the SQLite command-line tool:
> ```bash
> sqlite3 db/custom.db ".tables"
> sqlite3 db/custom.db "SELECT * FROM User LIMIT 5;"
> ```

---

## 6. Cron Jobs Setup

NEXVO uses cron jobs for automated financial calculations. These must be configured in Hostinger.

### Step 6.1: Access Cron Jobs

1. Go to **hPanel** → **Cron Jobs**
2. Select your domain (nexvo.id)

### Step 6.2: Add Daily Profit Cron

This cron runs daily at midnight to calculate and distribute profits:

| Field | Value |
|-------|-------|
| **Schedule** | Custom |
| **Minute** | 0 |
| **Hour** | 0 |
| **Day** | * |
| **Month** | * |
| **Weekday** | * |
| **Command** | `curl -X POST https://nexvo.id/api/cron/profit?secret=nexvo-cron-secret-2024` |

Cron expression: `0 0 * * *`

### Step 6.3: Add Weekly Salary Cron

This cron runs every Monday at midnight to calculate and distribute salaries:

| Field | Value |
|-------|-------|
| **Schedule** | Custom |
| **Minute** | 0 |
| **Hour** | 0 |
| **Day** | * |
| **Month** | * |
| **Weekday** | 1 |
| **Command** | `curl -X POST https://nexvo.id/api/cron/salary?secret=nexvo-cron-secret-2024` |

Cron expression: `0 0 * * 1`

### Step 6.4: Time Zone Adjustment

> ⚠️ **Important**: Hostinger cron jobs run in the **server's local time** (usually UTC or CET). If you need the crons to run at midnight **WIB (Western Indonesian Time, UTC+7)**, adjust the hour:

For midnight WIB (17:00 UTC):
- Daily profit: `0 17 * * *`
- Weekly salary: `0 17 * * 0` (Sunday 17:00 UTC = Monday 00:00 WIB)

Check your Hostinger server timezone:
```bash
date
timedatectl
```

---

## 7. Troubleshooting

### npm install fails with peer dependency errors

**Cause**: Missing or incorrect `.npmrc` file.

**Solution**: Ensure `.npmrc` exists in the project root with:
```
legacy-peer-deps=true
```

If it's missing, create it:
```bash
echo "legacy-peer-deps=true" > .npmrc
```

---

### Build fails with "Module not found"

**Cause**: Dependencies not installed or incompatible Node.js version.

**Solution**:
1. Delete `node_modules` and reinstall:
   ```bash
   rm -rf node_modules
   npm install
   ```
2. Check Node.js version matches (18.x or 20.x):
   ```bash
   node -v
   ```
3. Ensure `prisma generate` runs before `next build`:
   ```bash
   npx prisma generate
   ```

---

### Build fails with "out of memory"

**Cause**: Hostinger shared hosting has limited RAM (typically 512MB - 1GB for Node.js).

**Solution**: Increase Node.js memory limit:
```bash
NODE_OPTIONS="--max-old-space-size=512" npm run build
```

---

### Application starts but returns 502/503

**Cause**: Passenger can't find the entry point or the app crashed.

**Solution**:
1. Verify `app.js` exists in the project root
2. Verify the startup file in hPanel is set to `app.js`
3. Check the Node.js logs in hPanel → Node.js → Logs
4. Try running manually:
   ```bash
   cd ~/domains/nexvo.id/public_html
   npm run start
   ```

---

### Database errors / "Cannot open database"

**Cause**: `DATABASE_URL` path is incorrect or database file lacks permissions.

**Solution**:
1. Find your absolute path:
   ```bash
   pwd
   # e.g., /home/u123456789/domains/nexvo.id/public_html
   ```
2. Update `DATABASE_URL` in `.env`:
   ```
   DATABASE_URL=file:/home/u123456789/domains/nexvo.id/public_html/db/custom.db
   ```
3. Ensure the `db` directory and file have correct permissions:
   ```bash
   mkdir -p db
   chmod 755 db
   chmod 644 db/custom.db
   ```
4. Re-copy `.env` to standalone directory:
   ```bash
   cp .env .next/standalone/
   ```

---

### Email OTP not sending

**Cause**: SMTP configuration or password with special characters.

**Solution**:
1. Make sure `SMTP_PASS` is properly quoted in `.env` if it contains special characters:
   ```
   SMTP_PASS="3R#~tv=7D"
   ```
2. Verify SMTP credentials by testing in SSH:
   ```bash
   node -e "
     const nodemailer = require('nodemailer');
     const transporter = nodemailer.createTransport({
       host: 'smtp.hostinger.com',
       port: 465,
       secure: true,
       auth: { user: 'adminnexvo@nexvo.id', pass: '3R#~tv=7D' }
     });
     transporter.verify().then(() => console.log('SMTP OK')).catch(e => console.error(e));
   "
   ```

---

### Cron jobs not executing

**Cause**: Wrong URL, secret, or server timezone offset.

**Solution**:
1. Test the cron URL manually in SSH:
   ```bash
   curl -X POST https://nexvo.id/api/cron/profit?secret=nexvo-cron-secret-2024
   ```
2. If you get a 401/403, the `CRON_SECRET` environment variable doesn't match
3. Ensure `CRON_SECRET` is set in both:
   - `.env` file
   - Hostinger Node.js environment variables (hPanel → Node.js → Environment Variables)

---

### Changes not reflecting after deployment

**Cause**: Passenger caching or stale build.

**Solution**:
1. Restart the Node.js application in hPanel
2. If still stale, clear the build and rebuild:
   ```bash
   rm -rf .next
   npm run build
   ```
3. Restart the application again

---

### Checking Logs

View application logs in Hostinger:
1. Go to **hPanel** → **Node.js** → Your Application
2. Click **Logs**
3. Check both **Error Logs** and **Output Logs**

Via SSH:
```bash
# Passenger logs
cat ~/domains/nexvo.id/logs/nexvo.id.node.log

# Application output
tail -f ~/domains/nexvo.id/logs/nexvo.id.node.log
```

---

## Quick Deployment Summary

```bash
# 1. SSH into Hostinger
ssh u123456789@nexvo.id

# 2. Navigate to project
cd ~/domains/nexvo.id/public_html

# 3. Pull latest code
git pull origin main

# 4. Install dependencies
npm install

# 5. Build the application
npm run build

# 6. Push database schema (first time only)
npx prisma db push

# 7. Restart the application
# Go to hPanel → Node.js → Restart
```

---

## Important File Locations on Hostinger

| Item | Path |
|------|------|
| Project Root | `~/domains/nexvo.id/public_html/` |
| Standalone Build | `~/domains/nexvo.id/public_html/.next/standalone/` |
| Database | `~/domains/nexvo.id/public_html/db/custom.db` |
| Passenger Entry | `~/domains/nexvo.id/public_html/app.js` |
| Environment File | `~/domains/nexvo.id/public_html/.env` |
| Node.js Logs | `~/domains/nexvo.id/logs/nexvo.id.node.log` |

---

*Last updated: 2024*
