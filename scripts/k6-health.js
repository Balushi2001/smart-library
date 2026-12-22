import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'http://127.0.0.1:5000').replace(/\/+$/, '');

if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(BASE_URL)) {
  throw new Error(
    `Refusing non-local BASE_URL (${BASE_URL}). This k6 test is strictly restricted to localhost / 127.0.0.1.`
  );
}

export const options = {
  scenarios: {
    gradual_public_get: {
      executor: 'ramping-vus',
      startVUs: 2,
      stages: [
        // البداية بعدد صغير (2 مستخدم افتراضي)
        { duration: '5s', target: 2 },
        // الرفع التدريجي إلى 5 مستخدمين افتراضيين
        { duration: '5s', target: 5 },
        { duration: '10s', target: 5 },
        // الرفع التدريجي إلى 10 مستخدمين افتراضيين
        { duration: '5s', target: 10 },
        { duration: '10s', target: 10 },
        // خفض تدريجي لإنهاء الاختبار بأمان
        { duration: '3s', target: 0 },
      ],
      gracefulRampDown: '2s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<200'],
    checks: ['rate==1.0'],
  },
};

export default function () {
  const response = http.get(`${BASE_URL}/api/health`, {
    tags: { endpoint: 'public_health' },
  });

  check(response, {
    'HTTP status is 200': (r) => r.status === 200,
    'Content-Type is JSON': (r) =>
      String(r.headers['Content-Type'] || '').includes('application/json'),
    'Health payload reports ok': (r) => {
      try {
        const body = r.json();
        return body && body.success === true && body.status === 'ok';
      } catch {
        return false;
      }
    },
  });

  sleep(0.5);
}
