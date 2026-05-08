#!/bin/bash
cd /home/z/my-project
LOG="/home/z/my-project/dev.log"
echo "[$(date)] NEXVO Server Manager started" > "$LOG"

# Build if needed
if [ ! -d ".next/standalone" ]; then
  echo "[$(date)] Building..." >> "$LOG"
  NODE_OPTIONS="--max-old-space-size=768" npx next build >> "$LOG" 2>&1
  cp -r .next/static .next/standalone/.next/ 2>/dev/null
  cp -r public .next/standalone/ 2>/dev/null
  cp -r prisma .next/standalone/ 2>/dev/null
  cp -r db .next/standalone/ 2>/dev/null
  cp .env .next/standalone/ 2>/dev/null
fi

while true; do
  echo "[$(date)] Starting production server..." >> "$LOG"
  HOSTNAME=0.0.0.0 PORT=3000 node .next/standalone/server.js >> "$LOG" 2>&1
  EXIT=$?
  echo "[$(date)] Server exited ($EXIT). Restarting in 3s..." >> "$LOG"
  sleep 3
done
