#!/bin/bash
set -euo pipefail

# ===== 설정 =====
PROJECT_DIR="/Users/jayoon.yoon/k6-load-test/16-team-katopia-web-bigbang/test-spring-app"
PEM="~/.ssh/community.pem"  # ⚠️ 실제 PEM 파일 경로로 변경 필요
REMOTE_USER="ec2-user"
REMOTE_HOST="ktb-rian.com"  # 또는 EC2 IP 주소
REMOTE_DIR="/home/ec2-user/spring"

echo "======================================"
echo "Spring Boot Local CI Script"
echo "======================================"

echo ""
echo "1️⃣  Moving to project directory: $PROJECT_DIR"
cd "$PROJECT_DIR"

echo ""
echo "2️⃣  Building Spring Boot application..."
./gradlew clean build -x test

echo ""
echo "3️⃣  Checking build output..."
if [[ ! -f build/libs/test-app.jar ]]; then
  echo "❌ ERROR: JAR file not found!"
  exit 1
fi

JAR_SIZE=$(ls -lh build/libs/test-app.jar | awk '{print $5}')
echo "✅ JAR file created: test-app.jar (${JAR_SIZE})"

echo ""
echo "4️⃣  Transferring JAR to EC2: $REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"
scp -i "$PEM" build/libs/test-app.jar "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DIR}/"

echo ""
echo "======================================"
echo "✅ Spring Boot CI completed successfully!"
echo "======================================"
echo ""
echo "Next step: SSH to EC2 and run the CD script"
echo "  ssh -i $PEM ${REMOTE_USER}@${REMOTE_HOST}"
echo "  cd ${REMOTE_DIR} && ./deploy.sh"
