#!/bin/bash
# ============================================================
# NEXVO - Hostinger VPS Deployment Script
# Domain: nexvo.id
# ============================================================

set -e

echo "============================================================"
echo "  NEXVO Deployment Script for Hostinger VPS"
echo "  Domain: nexvo.id"
echo "============================================================"

# ---- Configuration ----
APP_DIR="/home/nexvo/nexvo"
APP_USER="nexvo"
NODE_VERSION="20"
BUN_VERSION="latest"

# ---- Step 1: System Dependencies ----
echo ""
echo "[1/8] Installing system dependencies..."
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl wget git build-essential nginx certbot python3-certbot-nginx

# ---- Step 2: Install Node.js ----
echo ""
echo "[2/8] Installing Node.js $NODE_VERSION..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | sudo -E bash -
    sudo apt install -y nodejs
fi
echo "Node.js version: $(node -v)"
echo "npm version: $(npm -v)"

# ---- Step 3: Install Bun ----
echo ""
echo "[3/8] Installing Bun..."
if ! command -v bun &> /dev/null; then
    curl -fsSL https://bun.sh/install | bash
    export PATH="$HOME/.bun/bin:$PATH"
fi
echo "Bun version: $(bun -v)"

# ---- Step 4: Install PM2 ----
echo ""
echo "[4/8] Installing PM2..."
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
fi
echo "PM2 version: $(pm2 -v)"

# ---- Step 5: Create app user and directory ----
echo ""
echo "[5/8] Setting up application directory..."
if ! id "$APP_USER" &>/dev/null; then
    sudo useradd -m -s /bin/bash "$APP_USER"
fi
sudo mkdir -p "$APP_DIR"
sudo mkdir -p "$APP_DIR/logs"
sudo chown -R "$APP_USER:$APP_USER" "$APP_DIR"

# ---- Step 6: Build application ----
echo ""
echo "[6/8] Building NEXVO application..."

# Install dependencies
echo "  Installing dependencies..."
bun install

# Generate Prisma client
echo "  Generating Prisma client..."
npx prisma generate

# Build Next.js standalone
echo "  Building Next.js..."
bun run build

echo "  Build completed successfully!"

# ---- Step 7: Configure Nginx ----
echo ""
echo "[7/8] Configuring Nginx..."
sudo cp deploy/nginx-nexvo.conf /etc/nginx/sites-available/nexvo
sudo ln -sf /etc/nginx/sites-available/nexvo /etc/nginx/sites-enabled/nexvo
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && echo "  Nginx config OK!" || echo "  Nginx config ERROR!"

# ---- Step 8: SSL Certificate ----
echo ""
echo "[8/8] Setting up SSL certificate..."
echo "  Run this AFTER your DNS is pointing to this server:"
echo "  sudo certbot --nginx -d nexvo.id -d www.nexvo.id"

echo ""
echo "============================================================"
echo "  Setup complete! Next steps:"
echo "============================================================"
echo ""
echo "1. Upload your project files to $APP_DIR"
echo "   rsync -avz --exclude 'node_modules' --exclude '.next' ./ $APP_USER@your-server:$APP_DIR/"
echo ""
echo "2. Copy and edit environment variables:"
echo "   cp deploy/.env.production $APP_DIR/.env"
echo "   nano $APP_DIR/.env"
echo ""
echo "3. On the server, run:"
echo "   cd $APP_DIR"
echo "   bun install"
echo "   npx prisma generate"
echo "   npx prisma db push"
echo "   bun run build"
echo "   pm2 start ecosystem.config.js"
echo "   pm2 save"
echo "   pm2 startup"
echo ""
echo "4. Setup SSL (after DNS is configured):"
echo "   sudo certbot --nginx -d nexvo.id -d www.nexvo.id"
echo ""
echo "============================================================"
