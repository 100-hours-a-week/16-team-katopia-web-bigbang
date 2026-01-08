#!/bin/bash
set -euo pipefail

# ===== 설정 =====
PORT=8080
APP_DIR="/home/ec2-user/spring"
JAR_NAME="test-app.jar"
LOG_FILE="spring.log"
PID_FILE="spring.pid"

echo "======================================"
echo "Spring Boot EC2 CD Script"
echo "======================================"

echo ""
echo "1️⃣  Finding process listening on :${PORT}..."

# ss 출력에서 pid=XXXX 뽑기 (없으면 빈 값)
PID="$(sudo ss -ltnp 2>/dev/null | grep ":${PORT} " | sed -n 's/.*pid=\([0-9]\+\).*/\1/p' | head -n 1 || true)"

if [[ -n "${PID}" ]]; then
  echo "   Found PID: ${PID}"

  echo ""
  echo "2️⃣  Stopping existing process (PID: ${PID})..."
  sudo kill "${PID}" || true

  # 종료 대기 (최대 20초)
  for i in {1..20}; do
    if sudo kill -0 "${PID}" 2>/dev/null; then
      sleep 1
    else
      echo "   Process stopped gracefully."
      break
    fi
  done

  # 아직 살아있으면 강제 종료
  if sudo kill -0 "${PID}" 2>/dev/null; then
    echo "   Still running -> force kill -9"
    sudo kill -9 "${PID}" || true
  fi
else
  echo "   No process is listening on :${PORT} (skip kill)"
fi

echo ""
echo "3️⃣  Moving to app directory: ${APP_DIR}"
cd "${APP_DIR}"

echo ""
echo "4️⃣  Starting new Spring Boot server..."
if [[ ! -f "${JAR_NAME}" ]]; then
  echo "   ❌ ERROR: JAR not found: ${APP_DIR}/${JAR_NAME}"
  echo "   Current files:"
  ls -al
  exit 1
fi

# nohup으로 백그라운드 실행
nohup java -jar "${JAR_NAME}" > "${LOG_FILE}" 2>&1 &
NEW_PID=$!
echo "${NEW_PID}" > "${PID_FILE}"

echo ""
echo "======================================"
echo "✅ Spring Boot deployment completed!"
echo "======================================"
echo "   PID: ${NEW_PID}"
echo "   Port: ${PORT}"
echo "   Log: tail -f ${APP_DIR}/${LOG_FILE}"
echo ""
echo "Check health:"
echo "   curl http://localhost:${PORT}/api/health"
