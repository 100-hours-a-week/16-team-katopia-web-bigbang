# Break Point 테스트 가이드

이 가이드는 CLAUDE.md에 정의된 빅뱅 배포 시나리오에서 서비스의 최대 수용 인원을 찾기 위한 Break Point 테스트 절차를 설명합니다.

## 📋 목차

1. [사전 준비](#사전-준비)
2. [로컬 빌드 및 배포](#로컬-빌드-및-배포)
3. [EC2 배포](#ec2-배포)
4. [K6 테스트 실행](#k6-테스트-실행)
5. [결과 분석](#결과-분석)

---

## 1️⃣ 사전 준비

### 로컬 환경
- ✅ Java 21 (Corretto 또는 OpenJDK)
- ✅ Gradle 8.5+
- ✅ Node.js 20+
- ✅ npm
- ✅ SSH 키 (`~/.ssh/community.pem`)

### EC2 환경 (Amazon Linux 2023)
CLAUDE.md의 "사전 준비" 섹션에 따라 다음 항목이 설치되어 있어야 합니다:

- ✅ JDK 21 (Amazon Corretto)
- ✅ Node.js 22
- ✅ MySQL 8.4
- ✅ Nginx

### K6 설치

```bash
# macOS
brew install k6

# Linux
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

---

## 2️⃣ 로컬 빌드 및 배포

### Spring Boot 빌드 및 전송

```bash
# 로컬에서 실행
./scripts/local/deploy-spring.sh
```

**스크립트 내용:**
1. Spring Boot 프로젝트 빌드 (`./gradlew clean build -x test`)
2. JAR 파일 생성 확인 (`test-app.jar`)
3. EC2로 SCP 전송

### Next.js 빌드 및 전송

```bash
# 로컬에서 실행
./scripts/local/deploy-nextjs.sh
```

**스크립트 내용:**
1. Next.js 프로젝트 빌드 (`npm run build`)
2. 필요한 파일만 압축 (`test-nextjs-app.tgz`)
3. EC2로 SCP 전송

---

## 3️⃣ EC2 배포

### MySQL 데이터베이스 설정

먼저 EC2에 SSH 접속:

```bash
ssh -i ~/.ssh/community.pem ec2-user@ktb-rian.com
```

MySQL 데이터베이스 생성:

```bash
# MySQL 루트 임시 비밀번호 확인
sudo grep 'temporary password' /var/log/mysqld.log

# MySQL 접속
mysql -u root -p

# 비밀번호 변경 및 데이터베이스 생성
ALTER USER 'root'@'localhost' IDENTIFIED BY 'YourNewPassword123!';
CREATE DATABASE testdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
FLUSH PRIVILEGES;
EXIT;
```

### posts 테이블 생성

```sql
# MySQL 재접속
mysql -u root -p

USE testdb;

-- posts 테이블 생성
CREATE TABLE posts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    author VARCHAR(100) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_created_at (created_at),
    INDEX idx_author (author)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 테이블 확인
DESCRIBE posts;
```

**참고:** Spring Boot의 `spring.jpa.hibernate.ddl-auto=update` 설정으로 자동 생성도 가능하지만, 명시적으로 생성하는 것을 권장합니다.

### 테스트 데이터 삽입 (선택사항)

```sql
USE testdb;

-- 샘플 게시물 100개 생성
INSERT INTO posts (title, content, author, created_at) VALUES
('테스트 게시물 1', '이것은 테스트 내용입니다.', 'user1', NOW()),
('테스트 게시물 2', '부하 테스트를 위한 샘플 데이터', 'user2', NOW()),
-- ... (더 많은 데이터 추가)
```

또는 스크립트로 자동 생성:

```bash
# EC2에서 실행
for i in {1..100}; do
  mysql -u root -p'YourPassword' testdb -e "INSERT INTO posts (title, content, author, created_at) VALUES ('Post $i', 'Content for post $i', 'user$(($RANDOM % 30))', NOW());"
done
```

### EC2 배포 스크립트 전송

먼저 로컬에서 EC2 배포 스크립트를 전송합니다:

```bash
# 로컬에서 실행
scp -i ~/.ssh/community.pem scripts/ec2/deploy-spring.sh ec2-user@ktb-rian.com:/home/ec2-user/spring/deploy.sh
scp -i ~/.ssh/community.pem scripts/ec2/deploy-nextjs.sh ec2-user@ktb-rian.com:/home/ec2-user/deploy-nextjs.sh
```

### Spring Boot 배포

```bash
# EC2에서 실행
cd /home/ec2-user/spring
chmod +x deploy.sh
./deploy.sh
```

배포 확인:

```bash
# 헬스체크
curl http://localhost:8080/api/health

# 로그 확인
tail -f /home/ec2-user/spring/spring.log
```

### Next.js 배포

```bash
# EC2에서 실행
cd /home/ec2-user
chmod +x deploy-nextjs.sh
./deploy-nextjs.sh
```

배포 확인:

```bash
# 헬스체크
curl http://localhost:3000

# 로그 확인
tail -f /home/ec2-user/nextjs/node.log
```

### Nginx 확인

```bash
# Nginx 설정 확인
sudo nginx -t

# Nginx 재시작 (필요시)
sudo systemctl reload nginx

# 전체 동작 확인
curl https://ktb-rian.com/api/health
```

---

## 4️⃣ K6 테스트 실행

### 워밍업 테스트 (서버 정상 작동 확인)

```bash
# 로컬에서 실행
k6 run k6-tests/warmup-test.js
```

**예상 결과:**
```
scenarios: (100.00%) 1 scenario, 10 max VUs, 1m0s max duration
     ✓ health check is 200
     ✓ posts list is 200
     ✓ search is 200

     checks.........................: 100.00%
     http_req_duration..............: avg=45.2ms p(95)=120ms
     http_req_failed................: 0.00%
```

### Break Point 테스트

```bash
# 로컬에서 실행
k6 run k6-tests/breakpoint-test.js

# JSON 결과 파일도 함께 출력하려면
k6 run --out json=results.json k6-tests/breakpoint-test.js
```

**테스트 단계:**
1. **1분**: 30 VU로 워밍업 (DAU 수준)
2. **2분**: 50 VU로 증가
3. **2분**: 100 VU로 증가
4. **2분**: 200 VU로 증가
5. **2분**: 300 VU로 증가
6. **2분**: 500 VU로 증가
7. **2분**: 750 VU로 증가
8. **2분**: 1000 VU까지 증가 (Break Point 탐색)
9. **1분**: 점진적 종료

**총 소요 시간:** 약 18분

### 실시간 모니터링

테스트 실행 중 EC2에서 실시간 모니터링:

```bash
# SSH로 EC2 접속 (별도 터미널)
ssh -i ~/.ssh/community.pem ec2-user@ktb-rian.com

# CPU, 메모리 모니터링 (1초마다 갱신)
watch -n 1 'echo "=== CPU ===" && mpstat 1 1 && echo "" && echo "=== Memory ===" && free -h'

# 또는 htop 사용
htop

# Spring Boot 로그 모니터링
tail -f /home/ec2-user/spring/spring.log

# Next.js 로그 모니터링
tail -f /home/ec2-user/nextjs/node.log
```

---

## 5️⃣ 결과 분석

### Break Point 판단 기준

서비스가 한계에 도달했다고 판단하는 기준:

| 지표 | 정상 범위 | ⚠️ 경고 | 🔴 Break Point |
|------|-----------|---------|---------------|
| **p(95) 응답 시간** | < 500ms | 500-1000ms | > 1000ms |
| **p(99) 응답 시간** | < 1000ms | 1000-3000ms | > 3000ms |
| **에러율** | < 1% | 1-5% | > 5% |
| **CPU 사용률** | < 70% | 70-85% | > 85% |
| **메모리 사용률** | < 80% | 80-90% | > 90% (swap 발생) |

### K6 결과 해석

```
====================================
  Break Point Test Summary
====================================

Performance Metrics:
  ✓ http_req_duration:
      avg=245.12ms
      min=23.45ms
      med=189.67ms
      max=3456.78ms
      p(90)=412.34ms
      p(95)=567.89ms ⭐  <-- 주목!
      p(99)=1234.56ms ⭐  <-- 주목!

Error Metrics:
  ✓ http_req_failed: 2.34% ⭐  <-- 주목!

Request Counts:
  ✓ post detail requests: 15234
  ✓ search requests: 3821
```

**분석 예시:**

- ✅ **p(95) < 500ms**: 정상
- ⚠️ **p(99) > 1000ms**: 경고 수준, 일부 요청이 느림
- 🔴 **에러율 2.34%**: 경고 수준 초과

→ **결론**: 이 부하 수준(VU 500-750 사이)에서 서비스 품질이 저하되기 시작. **Break Point는 약 600-700 VU**로 추정.

### 최대 수용 인원 계산

Break Point VU를 실제 사용자 수로 환산:

```
Break Point VU = 700 (예시)
평균 사용자 행동 주기 = 3초 (게시물 조회 + sleep)

최대 동시 접속자 = 700명
```

하지만 실제 DAU는 동시 접속이 아니므로:

```
피크 시간대 동시 접속률 = 10% (보수적 추정)
최대 DAU = 700 / 0.1 = 7,000명
```

---

## 📊 추가 분석 도구

### CloudWatch 메트릭 확인

AWS Console → CloudWatch → EC2 메트릭에서 확인:

- CPUUtilization
- NetworkIn/NetworkOut
- DiskReadBytes/DiskWriteBytes

### MySQL 성능 확인

```sql
-- 슬로우 쿼리 확인
SHOW PROCESSLIST;

-- 커넥션 수 확인
SHOW STATUS LIKE 'Threads_connected';
SHOW STATUS LIKE 'Max_used_connections';
```

---

## 🔧 트러블슈팅

### 에러율이 높을 때

1. **애플리케이션 로그 확인**:
   ```bash
   tail -100 /home/ec2-user/spring/spring.log
   ```

2. **MySQL 커넥션 풀 조정**:
   ```properties
   # application.properties
   spring.datasource.hikari.maximum-pool-size=20  # 기본 10에서 증가
   ```

3. **Nginx 설정 조정**:
   ```nginx
   worker_connections 2048;  # 기본 1024에서 증가
   ```

### 응답 시간이 느릴 때

1. **DB 인덱스 확인**:
   ```sql
   SHOW INDEX FROM posts;
   ```

2. **JVM 힙 메모리 증가**:
   ```bash
   java -Xmx2g -Xms1g -jar test-app.jar
   ```

---

## 📝 다음 단계

Break Point 테스트 완료 후:

1. **결과 문서화**: CLAUDE.md에 결과 추가
2. **개선 계획 수립**: 병목 지점 식별 및 최적화 방안
3. **스케일 아웃 고려**: ALB + 다중 인스턴스 구성 검토

---

## 🎯 체크리스트

배포 전:
- [ ] EC2 MySQL 설치 및 설정 완료
- [ ] EC2 Nginx 설정 완료
- [ ] 로컬 빌드 환경 준비 완료
- [ ] SSH 키 권한 확인 (`chmod 400 ~/.ssh/community.pem`)

배포:
- [ ] Spring Boot 로컬 빌드 성공
- [ ] Next.js 로컬 빌드 성공
- [ ] EC2로 파일 전송 완료
- [ ] EC2에서 Spring Boot 실행 확인
- [ ] EC2에서 Next.js 실행 확인
- [ ] Nginx 리버스 프록시 동작 확인

테스트:
- [ ] 워밍업 테스트 성공
- [ ] Break Point 테스트 실행
- [ ] 실시간 모니터링 데이터 수집
- [ ] 결과 분석 및 문서화

---

**문의사항이나 이슈가 있으면 팀에 공유해주세요!** 🚀
