#!/bin/bash
cd /home/z/my-project
LOG="/home/z/my-project/dev.log"
echo "[$(date)] NEXVO Server Manager started" > "$LOG"

# Sync files
cp -r .next/static .next/standalone/.next/ 2>/dev/null
cp -r public .next/standalone/ 2>/dev/null
cp -r prisma .next/standalone/ 2>/dev/null
cp -r db .next/standalone/ 2>/dev/null
cp .env .next/standalone/ 2>/dev/null

while true; do
  echo "[$(date)] Starting server..." >> "$LOG"
  HOSTNAME=0.0.0.0 PORT=3000 node -e "
    process.on('uncaughtException', function(err) {
      console.error('UNCAUGHT:', err.message || String(err));
    });
    process.on('unhandledRejection', function(reason) {
      console.error('UNHANDLED:', String(reason));
    });
    require('./.next/standalone/server.js');
  " >> "$LOG" 2>&1
  EXIT=$?
  echo "[$(date)] Server exited ($EXIT). Restarting in 3s..." >> "$LOG"
  sleep 3
done
