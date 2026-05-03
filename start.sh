#!/bin/bash
# Auto-restart script for Next.js dev server
cd /home/z/my-project

while true; do
  echo "[$(date)] Starting Next.js dev server..."
  NODE_OPTIONS='--max-old-space-size=512' npx next dev -p 3000 -H 0.0.0.0 2>&1 | tee dev.log &
  SERVER_PID=$!

  # Wait for server to be ready
  for i in $(seq 1 30); do
    sleep 1
    if curl -s -o /dev/null -w "" http://127.0.0.1:3000/ 2>/dev/null; then
      echo "[$(date)] Server is ready!"
      break
    fi
    if ! kill -0 $SERVER_PID 2>/dev/null; then
      echo "[$(date)] Server died during startup"
      break
    fi
  done

  # Wait for the process to die
  wait $SERVER_PID 2>/dev/null
  EXIT_CODE=$?
  echo "[$(date)] Server exited with code $EXIT_CODE, restarting in 3s..."
  sleep 3
done
