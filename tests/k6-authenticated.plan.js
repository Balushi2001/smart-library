/**
 * سيناريو اختبار k6 مُعدّ ومؤجّل التنفيذ (غير منفّذ تلقائياً لتجنّب اختبارات الضغط الثقيلة)
 * الهدف: قياس أداء مسارات GET المحمية (/api/books, /api/stats) محلياً بتدرج حتى 20 مستخدماً.
 * للتشغيل اليدوي ضد الخادم المحلي فقط:
 *   k6 run -e BASE_URL=http://127.0.0.1:5000 -e AUTH_TOKEN=<JWT> tests/k6-authenticated.plan.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'http://127.0.0.1:5000').replace(/\/+$/, '');
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';

if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(BASE_URL)) {
  throw new Error(`Refusing non-local BASE_URL (${BASE_URL}).`);
}

export const options = {
  stages: [
    { duration: '15s', target: 5 },
    { duration: '30s', target: 10 },
    { duration: '30s', target: 20 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<350'],
  },
};

export default function () {
  const params = {
    headers: { Authorization: `Bearer ${AUTH_TOKEN}` },
  };
  const booksRes = http.get(`${BASE_URL}/api/books?page=1&limit=10`, params);
  const statsRes = http.get(`${BASE_URL}/api/stats`, params);

  check(booksRes, { 'books 200': (r) => r.status === 200 });
  check(statsRes, { 'stats 200': (r) => r.status === 200 });
  sleep(1);
}
