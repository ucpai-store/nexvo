# NEXVO - Deployment Guide for Hostinger VPS
## Domain: nexvo.id

---

## PERSIAPAN HOSTINGER VPS

### 1. Beli VPS Hostinger
- Login ke Hostinger → VPS Hosting
- Pilih plan minimal **KVM 1** (1 vCPU, 4GB RAM, 50GB NVMe)
- OS: **Ubuntu 22.04 LTS**
- Setelah VPS aktif, catat IP address-nya

### 2. Setup DNS Domain
- Di Hostinger hPanel → Domain → nexvo.id → DNS Records
- Tambahkan A Record:
  - Type: A
  - Name: @
  - Points to: [IP VPS Anda]
  - TTL: 3600
- Tambahkan A Record kedua:
  - Type: A
  - Name: www
  - Points to: [IP VPS Anda]
  - TTL: 3600

---

## LANGKAH DEPLOYMENT

### Step 1: Akses VPS via SSH

```bash
ssh root@IP_VPS_ANDA
```

### Step 2: Update System & Install Dependencies

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl wget git build-essential nginx certbot python3-certbot-nginx
```

### Step 3: Install Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # harus v20.x
npm -v
```

### Step 4: Install Bun

```bash
curl -fsSL https://bun.sh/install | bash
source ~/.bashrc
bun -v
```

### Step 5: Install PM2

```bash
sudo npm install -g pm2
```

### Step 6: Buat User & Directory untuk NEXVO

```bash
sudo useradd -m -s /bin/bash nexvo
sudo mkdir -p /home/nexvo/nexvo
sudo mkdir -p /home/nexvo/nexvo/logs
sudo mkdir -p /home/nexvo/nexvo/db
sudo chown -R nexvo:nexvo /home/nexvo
```

### Step 7: Upload Project ke VPS

**Dari komputer lokal:**

```bash
# Build dulu di lokal
bun install
npx prisma generate
bun run build

# Upload ke VPS (ganti IP_VPS_ANDA)
rsync -avz --exclude 'node_modules' --exclude '.next' --exclude 'agent-ctx' --exclude 'download' ./ root@IP_VPS_ANDA:/home/nexvo/nexvo/
```

**Atau clone dari Git repository:**

```bash
su - nexvo
cd /home/nexvo/nexvo
git clone YOUR_REPO_URL .
```

### Step 8: Setup di Server

```bash
su - nexvo
cd /home/nexvo/nexvo

# Install dependencies
bun install

# Generate Prisma client
npx prisma generate

# Setup database
npx prisma db push

# Copy dan edit environment variables
cp deploy/.env.production .env
nano .env
```

**Edit .env dengan nilai yang benar:**

```env
DATABASE_URL=file:/home/nexvo/nexvo/db/production.db
JWT_SECRET=[GENERATE_DENGAN: openssl rand -base64 48]
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=adminnexvo@nexvo.id
SMTP_PASS=[PASSWORD_EMAIL_ANDA]
SMTP_FROM_EMAIL=adminnexvo@nexvo.id
SMTP_FROM_NAME=NEXVO
AI_API_KEY=
AI_API_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-3.5-turbo
PORT=3000
HOSTNAME=0.0.0.0
NODE_ENV=production
```

### Step 9: Build di Server

```bash
cd /home/nexvo/nexvo
bun run build
```

### Step 10: Copy Prisma ke Standalone Output

```bash
# Prisma engine perlu di-copy ke standalone output
mkdir -p .next/standalone/node_modules/.prisma
cp -r node_modules/.prisma .next/standalone/node_modules/
cp -r node_modules/@prisma .next/standalone/node_modules/
```

### Step 11: Setup PM2

```bash
cd /home/nexvo/nexvo
pm2 start ecosystem.config.js
pm2 save
pm2 startup
# PM2 akan menampilkan command, COPY dan JALANKAN command tersebut
```

### Step 12: Configure Nginx

```bash
sudo cp deploy/nginx-nexvo.conf /etc/nginx/sites-available/nexvo
sudo ln -sf /etc/nginx/sites-available/nexvo /etc/nginx/sites-enabled/nexvo
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

### Step 13: Setup SSL Certificate

```bash
# PASTIKAN DNS sudah pointing ke VPS sebelum ini!
sudo certbot --nginx -d nexvo.id -d www.nexvo.id
# Pilih: 2 (Redirect)
```

### Step 14: Verifikasi

- Buka https://nexvo.id di browser
- Harus menampilkan halaman login NEXVO

---

## PERINTAH SEHARI-HARI

### Lihat status aplikasi
```bash
pm2 status
pm2 logs nexvo
```

### Restart aplikasi
```bash
pm2 restart nexvo
```

### Update aplikasi (setelah ada perubahan)
```bash
cd /home/nexvo/nexvo
git pull                          # Jika pakai git
bun install                       # Jika ada dependency baru
npx prisma generate               # Jika schema berubah
npx prisma db push                # Jika schema berubah
bun run build                     # Build ulang

# Copy Prisma ke standalone
cp -r node_modules/.prisma .next/standalone/node_modules/
cp -r node_modules/@prisma .next/standalone/node_modules/

pm2 restart nexvo                 # Restart app
```

### Backup database
```bash
cp /home/nexvo/nexvo/db/production.db /home/nexvo/nexvo/db/backup-$(date +%Y%m%d).db
```

---

## FIREWALL (Opsional tapi disarankan)

```bash
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw enable
sudo ufw status
```

---

## TROUBLESHOOTING

### App tidak jalan?
```bash
pm2 logs nexvo --lines 50
```

### Database error?
```bash
ls -la /home/nexvo/nexvo/db/
npx prisma db push   # dari /home/nexvo/nexvo
```

### Nginx error?
```bash
sudo nginx -t
sudo tail -50 /var/log/nginx/nexvo_error.log
```

### Port 3000 sudah dipakai?
```bash
sudo lsof -i :3000
sudo kill -9 [PID]
pm2 restart nexvo
```

### SSL expired?
```bash
sudo certbot renew
sudo systemctl restart nginx
```

---

## UPLOAD LANGSUNG TANPA GIT (Alternatif)

Jika tidak pakai Git, upload langsung dari komputer lokal:

```bash
# Di komputer lokal
cd /path/to/nexvo-project

# Build dulu
bun install
npx prisma generate  
bun run build

# Upload semua kecuali yang tidak perlu
rsync -avz --progress \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'agent-ctx' \
  --exclude 'download' \
  --exclude '.git' \
  ./ root@IP_VPS:/home/nexvo/nexvo/

# Di server
ssh root@IP_VPS
cd /home/nexvo/nexvo
bun install
npx prisma generate
npx prisma db push

# Copy Prisma ke standalone setelah build
bun run build
mkdir -p .next/standalone/node_modules/.prisma
cp -r node_modules/.prisma .next/standalone/node_modules/
cp -r node_modules/@prisma .next/standalone/node_modules/

# Setup .env
cp deploy/.env.production .env
nano .env  # Edit sesuai server

pm2 start ecosystem.config.js
pm2 save
```
