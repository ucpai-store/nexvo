#!/bin/bash
# NEXVO Server Manager

cd /home/z/my-project
LOG="/home/z/my-project/dev.log"

cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" 2>/dev/null
  fi
  exit 0
}
trap cleanup SIGTERM SIGINT

echo "[$(date)] NEXVO Server Manager started" > "$LOG"

while true; do
  echo "[$(date)] Starting Next.js server..." >> "$LOG"
  
  HOSTNAME=0.0.0.0 PORT=3000 NODE_OPTIONS="--max-old-space-size=1024" node .next/standalone/server.js >> "$LOG" 2>&1 &
  SERVER_PID=$!
  
  # Wait for server to be ready
  sleep 3
  
  # Verify server is running
  if kill -0 $SERVER_PID 2>/dev/null; then
    echo "[$(date)] Server started (PID: $SERVER_PID)" >> "$LOG"
  else
    echo "[$(date)] Server failed to start" >> "$LOG"
    sleep 3
    continue
  fi
  
  # Wait for the server process
  wait "$SERVER_PID" 2>/dev/null
  EXIT_CODE=$?
  
  echo "[$(date)] Server exited with code $EXIT_CODE" >> "$LOG"
  
  # Brief pause before restart
  sleep 3
done
