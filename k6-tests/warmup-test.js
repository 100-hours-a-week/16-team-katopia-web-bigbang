import http from 'k6/http';
import { check, sleep } from 'k6';

// 간단한 워밍업 테스트 - 서버가 정상 작동하는지 확인
export const options = {
  vus: 10,           // 가상 사용자 10명
  duration: '30s',   // 30초 동안 실행
  thresholds: {
    'http_req_duration': ['p(95)<500'],
    'http_req_failed': ['rate<0.01'],
  },
};

const BASE_URL = 'https://ktb-rian.com';  // 또는 http://your-ec2-ip

export default function () {
  // 헬스체크
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    'health check is 200': (r) => r.status === 200,
    'health response has status UP': (r) => r.json('status') === 'UP',
  });

  sleep(1);

  // 게시물 목록 조회
  const postsRes = http.get(`${BASE_URL}/api/posts`);
  check(postsRes, {
    'posts list is 200': (r) => r.status === 200,
  });

  sleep(1);

  // 검색
  const searchRes = http.get(`${BASE_URL}/api/search?q=test`);
  check(searchRes, {
    'search is 200': (r) => r.status === 200,
  });

  sleep(1);
}
