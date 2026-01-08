#!/bin/bash
set -euo pipefail

# ===== 설정 =====
PORT=3000
ARCHIVE="/home/ec2-user/nextjs.tgz"
APP_DIR="/home/ec2-user/nextjs"
LOG_FILE="node.log"
PID_FILE="next.pid"

echo "======================================"
echo "Next.js EC2 CD Script"
echo "======================================"

echo ""
echo "1️⃣  Extracting archive: ${ARCHIVE} -> ${APP_DIR}"

if [[ ! -f "${ARCHIVE}" ]]; then
  echo "   ❌ ERROR: archive not found: ${ARCHIVE}"
  exit 1
fi

mkdir -p "${APP_DIR}"
tar xzf "${ARCHIVE}" -C "${APP_DIR}" --strip-components=1

echo ""
echo "2️⃣  Finding process listening on :${PORT}..."

PID="$(sudo ss -ltnp 2>/dev/null | grep ":${PORT} " | sed -n 's/.*pid=\([0-9]\+\).*/\1/p' | head -n 1 || true)"

if [[ -n "${PID}" ]]; then
  echo "   Found PID: ${PID}"

  echo ""
  echo "3️⃣  Stopping existing process (PID: ${PID})..."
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
echo "4️⃣  Moving to app directory: ${APP_DIR}"
cd "${APP_DIR}"

# package.json 존재 확인
if [[ ! -f "package.json" ]]; then
  echo "   ❌ ERROR: package.json not found in ${APP_DIR}"
  echo "   Current files:"
  ls -al
  exit 1
fi

echo ""
echo "5️⃣  Installing production dependencies..."
npm install --production

echo ""
echo "6️⃣  Starting Next.js server..."
nohup npm run start > "${LOG_FILE}" 2>&1 &
NEW_PID=$!
echo "${NEW_PID}" > "${PID_FILE}"

echo ""
echo "======================================"
echo "✅ Next.js deployment completed!"
echo "======================================"
echo "   PID: ${NEW_PID}"
echo "   Port: ${PORT}"
echo "   Log: tail -f ${APP_DIR}/${LOG_FILE}"
echo ""
echo "Check health:"
echo "   curl http://localhost:${PORT}"
