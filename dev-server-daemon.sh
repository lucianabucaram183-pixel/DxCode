#!/bin/bash
# 持久化守护脚本：托管 vite dev server（端口 4001）
# 进程异常退出后自动重启，确保本地预览不再频繁 ERR_CONNECTION_REFUSED
set -u

PORT=4001
LOG_FILE="/tmp/vite-dxcl-daemon.log"
PID_FILE="/tmp/vite-dxcl-daemon.pid"

# 记录守护进程自身 PID
echo $$ > "$PID_FILE"

echo "[$(date)] dev-server-daemon started (pid=$$)" >> "$LOG_FILE"

while true; do
  echo "[$(date)] starting vite dev (port $PORT)..." >> "$LOG_FILE"
  npm run dev >> "$LOG_FILE" 2>&1
  echo "[$(date)] vite dev exited (code=$?), restarting in 2s..." >> "$LOG_FILE"
  sleep 2
done
