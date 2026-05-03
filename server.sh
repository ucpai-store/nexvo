#!/bin/bash
# Robust auto-restart script for Next.js server
# Uses a flag file to detect crashes and restart

cd /home/z/my-project
FLAG="/tmp/nexvo_server_alive"
LOG="/home/z/my-project/dev.log"

# Cleanup function
cleanup() {
  rm -f "$FLAG"
  exit 0
}
trap cleanup SIGTERM SIGINT

echo "[$(date)] NEXVO Server Manager started" > "$LOG"

while true; do
  echo "[$(date)] Starting Next.js server..." >> "$LOG"
  
  # Start the server
  HOSTNAME=0.0.0.0 PORT=3000 node .next/standalone/server.js >> "$LOG" 2>&1 &
  SERVER_PID=$!
  
  # Write PID to flag file
  echo "$SERVER_PID" > "$FLAG"
  
  # Wait for the server process
  wait "$SERVER_PID" 2>/dev/null
  EXIT_CODE=$?
  
  echo "[$(date)] Server exited with code $EXIT_CODE" >> "$LOG"
  rm -f "$FLAG"
  
  # Brief pause before restart
  sleep 2
done
