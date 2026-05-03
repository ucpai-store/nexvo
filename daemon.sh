#!/bin/bash
cd /home/z/my-project
while true; do
  HOSTNAME=0.0.0.0 PORT=3000 NODE_OPTIONS="--max-old-space-size=1024" node .next/standalone/server.js >> /home/z/my-project/dev.log 2>&1
  echo "[$(date)] Server exited. Restarting in 2s..." >> /home/z/my-project/dev.log
  sleep 2
done
