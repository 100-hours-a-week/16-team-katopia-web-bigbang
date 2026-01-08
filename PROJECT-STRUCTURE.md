# Break Point 테스트 프로젝트 구조

```
16-team-katopia-web-bigbang/
│
├── CLAUDE.md                      # 빅뱅 배포 및 인프라 설계 문서
├── README-BREAKPOINT-TEST.md      # Break Point 테스트 실행 가이드
├── PROJECT-STRUCTURE.md           # 이 파일
│
├── test-spring-app/               # Spring Boot 테스트 애플리케이션
│   ├── src/
│   │   └── main/
│   │       ├── java/com/katopia/testapp/
│   │       │   ├── TestApplication.java      # 메인 애플리케이션
│   │       │   ├── Post.java                 # 게시물 엔티티
│   │       │   ├── PostRepository.java       # JPA 리포지토리
│   │       │   └── PostController.java       # REST API 컨트롤러
│   │       └── resources/
│   │           └── application.properties    # DB 및 JPA 설정
│   ├── build.gradle                          # 의존성 관리
│   ├── settings.gradle
│   └── build/libs/
│       └── test-app.jar                      # 빌드 결과물 (44MB)
│
├── test-nextjs-app/               # Next.js 테스트 애플리케이션
│   ├── src/app/
│   │   ├── page.tsx               # 홈페이지
│   │   ├── layout.tsx             # 레이아웃
│   │   ├── globals.css            # 전역 스타일
│   │   └── posts/
│   │       └── page.tsx           # 게시물 목록 페이지
│   ├── package.json               # 의존성 관리
│   ├── next.config.js             # Next.js 설정
│   ├── tsconfig.json              # TypeScript 설정
│   └── .next/                     # 빌드 결과물
│
├── scripts/                       # 배포 스크립트
│   ├── local/                     # 로컬 CI 스크립트
│   │   ├── deploy-spring.sh      # Spring Boot 빌드 & 전송
│   │   └── deploy-nextjs.sh      # Next.js 빌드 & 전송
│   └── ec2/                       # EC2 CD 스크립트
│       ├── deploy-spring.sh      # Spring Boot 배포
│       └── deploy-nextjs.sh      # Next.js 배포
│
└── k6-tests/                      # K6 부하 테스트 스크립트
    ├── warmup-test.js             # 워밍업 테스트 (10 VU, 30초)
    └── breakpoint-test.js         # Break Point 테스트 (30~1000 VU)
```

---

## 📦 주요 컴포넌트

### 1. Spring Boot API (백엔드)

**포트:** 8080

**엔드포인트:**
- `GET /api/health` - 헬스체크
- `GET /api/posts` - 게시물 목록 (최근 20개)
- `GET /api/posts/{id}` - 게시물 상세 조회
- `POST /api/posts` - 게시물 작성
- `GET /api/search?q=keyword` - 게시물 검색

**데이터베이스:**
- MySQL 8.4
- 데이터베이스명: `testdb`
- 테이블: `posts` (id, title, content, author, created_at)

**의존성:**
- Spring Boot 3.2.1
- Spring Data JPA
- MySQL Connector
- Lombok

### 2. Next.js (프론트엔드)

**포트:** 3000

**페이지:**
- `/` - 홈페이지
- `/posts` - 게시물 목록
- `/search` - 검색 (예정)

**특징:**
- App Router 사용
- Server-Side Rendering (SSR)
- Static Generation 일부 적용

### 3. Nginx (리버스 프록시)

**포트:** 80 (HTTP), 443 (HTTPS)

**라우팅:**
- `/api/*` → Spring Boot (8080)
- `/*` → Next.js (3000)

**TLS:** Let's Encrypt (certbot)

---

## 🔄 배포 플로우

### 로컬 (CI)

```
1. Spring Boot 빌드
   ./gradlew clean build -x test

2. Next.js 빌드
   npm run build

3. 빌드 결과물 압축/전송
   scp → EC2
```

### EC2 (CD)

```
1. 기존 프로세스 종료
   kill PID (port 8080, 3000)

2. 새 프로세스 시작
   nohup java -jar test-app.jar &
   nohup npm run start &

3. Nginx 라우팅
   /api/* → 8080
   /* → 3000
```

---

## 📊 K6 테스트 시나리오

### Warmup Test (warmup-test.js)

- **목적:** 서버 정상 작동 확인
- **VU:** 10
- **Duration:** 30초
- **Thresholds:** p(95) < 500ms, 에러율 < 1%

### Break Point Test (breakpoint-test.js)

- **목적:** 서비스 최대 수용 인원 탐색
- **VU 증가:** 30 → 50 → 100 → 200 → 300 → 500 → 750 → 1000
- **Duration:** 총 18분
- **Thresholds:** p(95) < 500ms, p(99) < 1s, 에러율 < 5%

**시나리오 (CLAUDE.md 기반):**
1. 게시물 상세 조회 (높은 빈도)
2. 검색 (25% 확률)
3. 게시물 목록 조회 (10% 확률)

---

## 🎯 측정 지표

### 성능 지표

| 지표 | 설명 | 목표 |
|------|------|------|
| **p(95)** | 95% 요청의 응답 시간 | < 500ms |
| **p(99)** | 99% 요청의 응답 시간 | < 1000ms |
| **평균 응답 시간** | 전체 요청 평균 | < 300ms |
| **최대 응답 시간** | 가장 느린 요청 | < 3000ms |

### 에러 지표

| 지표 | 설명 | 목표 |
|------|------|------|
| **http_req_failed** | HTTP 요청 실패율 | < 1% |
| **에러율** | 커스텀 에러 발생률 | < 5% |

### 시스템 지표

| 지표 | 설명 | 경고 기준 | Break Point |
|------|------|-----------|-------------|
| **CPU 사용률** | EC2 CPU 사용률 | 70% | 85% |
| **메모리 사용률** | EC2 메모리 사용률 | 80% | 90% |
| **디스크 I/O** | 읽기/쓰기 속도 | - | 병목 발생 |
| **네트워크** | In/Out 트래픽 | - | 대역폭 제한 |

---

## 📝 다음 단계 (실행 순서)

1. **EC2 환경 준비**
   - [ ] MySQL 설치 및 testdb 생성
   - [ ] 테스트 데이터 삽입 (100개 게시물)
   - [ ] Nginx 설정 확인

2. **로컬에서 빌드 및 전송**
   ```bash
   ./scripts/local/deploy-spring.sh
   ./scripts/local/deploy-nextjs.sh
   ```

3. **EC2에서 배포**
   ```bash
   ssh -i ~/.ssh/community.pem ec2-user@ktb-rian.com
   cd /home/ec2-user/spring && ./deploy.sh
   cd /home/ec2-user && ./deploy-nextjs.sh
   ```

4. **서비스 확인**
   ```bash
   curl https://ktb-rian.com/api/health
   curl https://ktb-rian.com
   ```

5. **K6 테스트 실행**
   ```bash
   # 워밍업
   k6 run k6-tests/warmup-test.js

   # Break Point 테스트
   k6 run k6-tests/breakpoint-test.js
   ```

6. **결과 분석 및 문서화**
   - p(95), p(99), 에러율 확인
   - CPU/메모리 사용률 분석
   - Break Point VU 식별
   - 최대 DAU 계산

---

## 🔍 트러블슈팅 가이드

자세한 내용은 `README-BREAKPOINT-TEST.md`의 트러블슈팅 섹션 참조.

---

**모든 준비가 완료되었습니다! README-BREAKPOINT-TEST.md를 참고하여 테스트를 진행하세요.** 🚀
