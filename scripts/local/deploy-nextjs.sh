#!/bin/bash
set -euo pipefail

# ===== 설정 =====
PROJECT_DIR="/Users/jayoon.yoon/k6-load-test/16-team-katopia-web-bigbang/test-nextjs-app"
BASE_DIR="/Users/jayoon.yoon/k6-load-test/16-team-katopia-web-bigbang"
ARCHIVE_NAME="test-nextjs-app.tgz"

PEM="~/.ssh/community.pem"  # ⚠️ 실제 PEM 파일 경로로 변경 필요
REMOTE_USER="ec2-user"
REMOTE_HOST="ktb-rian.com"  # 또는 EC2 IP 주소
REMOTE_PATH="/home/ec2-user/nextjs.tgz"

echo "======================================"
echo "Next.js Local CI Script"
echo "======================================"

echo ""
echo "1️⃣  Moving to project directory: $PROJECT_DIR"
cd "$PROJECT_DIR"

echo ""
echo "2️⃣  Building Next.js application..."
npm run build

echo ""
echo "3️⃣  Creating archive: $ARCHIVE_NAME"
cd "$BASE_DIR"
rm -f "$ARCHIVE_NAME"
tar czf "$ARCHIVE_NAME" \
  test-nextjs-app/package.json \
  test-nextjs-app/package-lock.json \
  test-nextjs-app/next.config.js \
  test-nextjs-app/.next \
  test-nextjs-app/public \
  test-nextjs-app/src

ARCHIVE_SIZE=$(ls -lh "$ARCHIVE_NAME" | awk '{print $5}')
echo "✅ Archive created: $ARCHIVE_NAME (${ARCHIVE_SIZE})"

echo ""
echo "4️⃣  Transferring archive to EC2: $REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH"
scp -i "$PEM" "$ARCHIVE_NAME" "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}"

echo ""
echo "======================================"
echo "✅ Next.js CI completed successfully!"
echo "======================================"
echo ""
echo "Next step: SSH to EC2 and run the CD script"
echo "  ssh -i $PEM ${REMOTE_USER}@${REMOTE_HOST}"
echo "  cd /home/ec2-user && ./deploy-nextjs.sh"
