#!/bin/bash
# NEXVO Production Server Daemon
# This script runs the Next.js standalone server with auto-restart

cd /home/nexvo/nexvo

while true; do
  HOSTNAME=0.0.0.0 PORT=3000 NODE_ENV=production NODE_OPTIONS="--max-old-space-size=1024" node .next/standalone/server.js >> /home/nexvo/nexvo/logs/server.log 2>&1
  echo "[$(date)] Server exited. Restarting in 3s..." >> /home/nexvo/nexvo/logs/server.log
  sleep 3
done
