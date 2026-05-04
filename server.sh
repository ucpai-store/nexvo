#!/bin/bash
cd /home/z/my-project
LOG="/home/z/my-project/dev.log"
echo "[$(date)] NEXVO Server Manager started" > "$LOG"
while true; do
  echo "[$(date)] Starting dev server..." >> "$LOG"
  HOSTNAME=0.0.0.0 PORT=3000 NODE_OPTIONS="--max-old-space-size=1024" npx next dev -p 3000 -H 0.0.0.0 >> "$LOG" 2>&1
  EXIT=$?
  echo "[$(date)] Server exited ($EXIT). Restarting in 2s..." >> "$LOG"
  sleep 2
done
