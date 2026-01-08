import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// 커스텀 메트릭
const errorRate = new Rate('errors');
const postDetailRequests = new Counter('post_detail_requests');
const searchRequests = new Counter('search_requests');

// 테스트 설정 - Break Point 탐색을 위한 점진적 증가
export const options = {
  stages: [
    { duration: '1m', target: 1000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 2000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 3000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 4000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 5000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 6000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 7000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 8000 },  // 1000 VU까지 증가 (Break point 탐색)
    { duration: '1m', target: 0 },     // 점진적 종료
  ],
  thresholds: {
    'http_req_duration': [
      'p(95)<500',   // 95%의 요청이 500ms 미만
      'p(99)<1000',  // 99%의 요청이 1초 미만
    ],
    'http_req_failed': ['rate<0.05'],  // 에러율 5% 미만
    'errors': ['rate<0.05'],
  },
};

const BASE_URL = 'https://ktb-rian.com';  // 또는 http://your-ec2-ip

export default function () {
  // CLAUDE.md에 정의된 시나리오를 반영
  // 1. 게시물 상세 조회 (1인당 하루 20번, 가장 높은 RPS)

  const postId = Math.floor(Math.random() * 100) + 1;  // 1~100 사이 랜덤 ID

  const postDetailResponse = http.get(`${BASE_URL}/api/posts/${postId}`);
  const postDetailSuccess = check(postDetailResponse, {
    'post detail status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'post detail response time < 500ms': (r) => r.timings.duration < 500,
  });

  if (!postDetailSuccess) {
    errorRate.add(1);
  }
  postDetailRequests.add(1);

  sleep(1);

  // 2. 검색 (1인당 하루 5번, 게시물 조회 대비 1:4 비율)
  if (Math.random() < 0.25) {  // 25% 확률로 검색 수행
    const keywords = ['test', 'hello', 'world', 'katopia', 'post'];
    const keyword = keywords[Math.floor(Math.random() * keywords.length)];

    const searchResponse = http.get(`${BASE_URL}/api/search?q=${keyword}`);
    const searchSuccess = check(searchResponse, {
      'search status is 200': (r) => r.status === 200,
      'search response time < 1000ms': (r) => r.timings.duration < 1000,
    });

    if (!searchSuccess) {
      errorRate.add(1);
    }
    searchRequests.add(1);

    sleep(1);
  }

  // 3. 게시물 목록 조회 (간헐적)
  if (Math.random() < 0.1) {  // 10% 확률
    const postsResponse = http.get(`${BASE_URL}/api/posts`);
    check(postsResponse, {
      'posts list status is 200': (r) => r.status === 200,
      'posts list response time < 1000ms': (r) => r.timings.duration < 1000,
    });
  }

  sleep(1);
}

export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'summary.json': JSON.stringify(data),
  };
}

function textSummary(data, options = {}) {
  const indent = options.indent || '';
  const enableColors = options.enableColors || false;

  let summary = '\n';
  summary += `${indent}====================================\n`;
  summary += `${indent}  Break Point Test Summary\n`;
  summary += `${indent}====================================\n\n`;

  summary += `${indent}Scenarios:\n`;
  if (data.metrics.iterations) {
    summary += `${indent}  ✓ iterations: ${data.metrics.iterations.values.count}\n`;
  }

  summary += `\n${indent}Performance Metrics:\n`;
  if (data.metrics.http_req_duration) {
    const duration = data.metrics.http_req_duration.values;
    summary += `${indent}  ✓ http_req_duration:\n`;
    summary += `${indent}      avg=${duration.avg.toFixed(2)}ms\n`;
    summary += `${indent}      min=${duration.min.toFixed(2)}ms\n`;
    summary += `${indent}      med=${duration.med.toFixed(2)}ms\n`;
    summary += `${indent}      max=${duration.max.toFixed(2)}ms\n`;
    summary += `${indent}      p(90)=${duration['p(90)'].toFixed(2)}ms\n`;
    summary += `${indent}      p(95)=${duration['p(95)'].toFixed(2)}ms ⭐\n`;
    summary += `${indent}      p(99)=${duration['p(99)'].toFixed(2)}ms ⭐\n`;
  }

  summary += `\n${indent}Error Metrics:\n`;
  if (data.metrics.http_req_failed) {
    const failedRate = data.metrics.http_req_failed.values.rate * 100;
    summary += `${indent}  ✓ http_req_failed: ${failedRate.toFixed(2)}% ⭐\n`;
  }

  if (data.metrics.errors) {
    const errorRateValue = data.metrics.errors.values.rate * 100;
    summary += `${indent}  ✓ custom error rate: ${errorRateValue.toFixed(2)}%\n`;
  }

  summary += `\n${indent}Request Counts:\n`;
  if (data.metrics.post_detail_requests) {
    summary += `${indent}  ✓ post detail requests: ${data.metrics.post_detail_requests.values.count}\n`;
  }
  if (data.metrics.search_requests) {
    summary += `${indent}  ✓ search requests: ${data.metrics.search_requests.values.count}\n`;
  }

  summary += `\n${indent}====================================\n`;

  return summary;
}
