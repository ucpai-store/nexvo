# NEXVO - Deployment Guide: Hostinger Node.js Hosting
## Domain: nexvo.id

---

## PERSYARATAN

- ✅ Hostinger plan: **Business Web Hosting** atau **Cloud Hosting**
- ✅ Domain nexvo.id sudah di-setup di Hostinger
- ✅ Akses ke hPanel (hostinger.com/hpanel)

---

## CARA 1: DEPLOY VIA GITHUB (RECOMMENDED)

### Step 1: Push Project ke GitHub

1. Buat repository baru di GitHub (bisa private)
2. Di komputer lokal:

```bash
cd /home/z/my-project

# Init git (jika belum)
git init
git add .
git commit -m "NEXVO production ready"

# Push ke GitHub
git remote add origin https://github.com/USERNAME/nexvo.git
git branch -M main
git push -u origin main
```

### Step 2: Setup di Hostinger hPanel

1. Login ke **hPanel** → **Websites**
2. Klik **nexvo.id** → **Dashboard**
3. Klik **Import Git Repository**
4. Authorize GitHub dan pilih repository NEXVO
5. Hostinger akan auto-detect **Next.js**

### Step 3: Konfigurasi Build Settings

Di halaman deployment settings:

| Setting | Value |
|---------|-------|
| **Framework** | Next.js (auto-detected) |
| **Node.js version** | 20.x atau 22.x |
| **Build command** | `npm run build` |
| **Start command** | `npm run start` |

> **PENTING**: Jangan pakai `-p $PORT` karena standalone server.js sudah otomatis baca `process.env.PORT`

### Step 4: Set Environment Variables

Klik **Environment variables** → **Import from .env file**

Paste ini:

```
DATABASE_URL=file:./db/production.db
JWT_SECRET=N3xV0_S3cur3_JWT_T0k3n_K3y_2024_Pr0d
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=adminnexvo@nexvo.id
SMTP_PASS=3R#~tv=7D
SMTP_FROM_EMAIL=adminnexvo@nexvo.id
SMTP_FROM_NAME=NEXVO
HOSTNAME=0.0.0.0
NODE_ENV=production
```

### Step 5: Deploy!

Klik **Deploy** dan tunggu build selesai (biasanya 2-5 menit).

### Step 6: Setup Database

Setelah deploy berhasil, akses via SSH:

```bash
# Akses SSH dari hPanel > Websites > nexvo.id > Dashboard > SSH Access
cd ~/domains/nexvo.id/nodejs

# Buat folder database
mkdir -p db

# Push schema ke database
npx prisma db push

# Seed data awal (admin, payment methods, dll)
npm run db:seed 2>/dev/null || node prisma/seed.js 2>/dev/null
```

Jika tidak bisa SSH, buka browser:
```
https://nexvo.id/api/seed
```
Ini akan membuat admin default dan data awal.

### Step 7: Verifikasi

Buka **https://nexvo.id** — harus tampil halaman login NEXVO!

---

## CARA 2: DEPLOY VIA ZIP UPLOAD

### Step 1: Build di Lokal

```bash
cd /home/z/my-project

# Install dependencies
npm install

# Build project
npm run build
```

### Step 2: Buat ZIP Package

Upload semua file project KECUALI:
- `node_modules/` (akan di-install oleh Hostinger)
- `.next/` (akan di-build oleh Hostinger)
- `.git/`
- `skills/`
- `agent-ctx/`

Yang HARUS di-include:
- `src/`
- `prisma/`
- `public/`
- `db/` (folder kosong untuk SQLite)
- `package.json`
- `next.config.ts`
- `tsconfig.json`
- `postcss.config.mjs`
- `.env` (untuk reference)
- `tailwind.config.ts` (jika ada)

### Step 3: Upload via hPanel

1. hPanel → **Websites** → **nexvo.id** → **Dashboard**
2. Klik **Add Website** → **Node.js**
3. Pilih **Upload ZIP file**
4. Upload ZIP yang sudah dibuat
5. Set build/start commands dan environment variables (sama seperti Cara 1)

---

## CARA 3: DEPLOY VIA FILE MANAGER (MANUAL)

### Step 1: Akses File Manager

1. hPanel → **File Manager**
2. Navigate ke `/home/{username}/domains/nexvo.id/nodejs/`

### Step 2: Upload Files

Upload semua project files ke folder `nodejs/` kecuali `node_modules/` dan `.next/`

### Step 3: SSH & Build

```bash
ssh username@nexvo.id
cd ~/domains/nexvo.id/nodejs

# Install dependencies
npm install

# Build
npm run build

# Setup database
mkdir -p db
npx prisma db push
```

### Step 4: Set Environment Variables

Via hPanel Dashboard → Environment Variables (sama seperti Cara 1)

---

## SETELAH DEPLOY: VERIFIKASI SEMUA FITUR

### 1. Website Berjalan
- ✅ https://nexvo.id menampilkan halaman login
- ✅ Bisa register akun baru
- ✅ OTP WhatsApp berfungsi
- ✅ Login berhasil masuk dashboard

### 2. Deposit
- ✅ Pilih nominal → QRIS muncul
- ✅ Upload bukti pembayaran
- ✅ Admin approve → saldo masuk
- ✅ Fee admin 500 terpotong otomatis

### 3. Withdraw
- ✅ Tambah rekening bank
- ✅ Request withdraw
- ✅ Fee 10% terpotong

### 4. Paket Investasi
- ✅ Beli paket dari saldo
- ✅ Profit harian masuk ke profit balance

### 5. Referral & Matching Profit
- ✅ Kode referral berfungsi
- ✅ Bonus referral masuk 5 level
- ✅ Matching profit dihitung dengan benar

### 6. AI Chat
- ✅ FAQ instant response
- ✅ AI fallback via z-ai-web-dev-sdk

### 7. Admin Panel
- ✅ Login admin
- ✅ Approve/reject deposit
- ✅ Kelola payment methods (QRIS & USDT)
- ✅ Kelola paket investasi
- ✅ Kelola banner, testimonial, dll

---

## UPDATE APLIKASI

### Via GitHub (jika pakai Cara 1)

1. Push perubahan ke GitHub:
```bash
git add .
git commit -m "Update: deskripsi perubahan"
git push
```

2. Di hPanel → **Websites** → **nexvo.id** → **Dashboard**
3. Klik **Deployments** → **Redeploy**

### Via ZIP (jika pakai Cara 2)

1. Re-upload ZIP baru
2. Klik **Redeploy**

---

## TROUBLESHOOTING

### Build Gagal
- Cek deployment logs di hPanel
- Pastikan semua dependencies di `dependencies` (bukan `devDependencies`)
- Pastikan Node.js version 20.x atau 22.x

### 502 Bad Gateway
- App crash. Cek logs di Dashboard
- Mungkin environment variable belum di-set
- Mungkin database belum di-setup → jalankan `npx prisma db push`

### 403 Forbidden
- Redeploy untuk regenerate `.htaccess`
- Jangan edit `.htaccess` manual

### Database Error
- Pastikan `DATABASE_URL` benar
- Pastikan folder `db/` ada dan writable
- Cek dengan `npx prisma db push` via SSH

### Gambar/File Tidak Muncul
- Pastikan `public/` folder ter-copy
- Cek file permissions

### AI Chat Tidak Berfungsi
- FAQ harusnya tetap jalan (tanpa API key)
- AI fallback butuh z-ai-web-dev-sdk (sudah di dependencies)
- Jika AI error, FAQ tetap memberikan response

---

## RESTART APLIKASI

Di hPanel → **Websites** → **nexvo.id** → **Dashboard**:
- Klik status **Running** → **Restart**
- Atau: **Deployments** → **Settings and redeploy**
