import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_DIR = path.join(ROOT_DIR, 'server');

const SUPER_ADMIN_USERNAME =
  process.env.SUPER_ADMIN_USERNAME?.trim() || 'superadmin';
const SUPER_ADMIN_PASSWORD =
  process.env.SUPER_ADMIN_PASSWORD || 'Admin@12345';

const DEFAULT_LIVE_URL = 'http://127.0.0.1:5000';
const EPHEMERAL_PORT = Number(process.env.SMOKE_PORT) || 5075;

const timings = [];

async function timedRequest(label, url, options = {}) {
  const start = performance.now();
  const response = await fetch(url, options);
  const elapsedMs = Number((performance.now() - start).toFixed(2));

  let body = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    body = await response.json();
  } else {
    await response.arrayBuffer();
  }

  timings.push({
    step: label,
    status: response.status,
    ms: elapsedMs,
  });

  return { response, body, elapsedMs };
}

async function isServerHealthy(baseUrl) {
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}

async function resolveTargetServer() {
  const explicitUrl = process.env.SMOKE_BASE_URL?.trim();
  if (explicitUrl) {
    const healthy = await isServerHealthy(explicitUrl);
    if (!healthy) {
      throw new Error(`الخادم غير متاح على ${explicitUrl}`);
    }
    return { baseUrl: explicitUrl, stopServer: async () => {} };
  }

  if (await isServerHealthy(DEFAULT_LIVE_URL)) {
    return { baseUrl: DEFAULT_LIVE_URL, stopServer: async () => {} };
  }

  const baseUrl = `http://127.0.0.1:${EPHEMERAL_PORT}`;
  const proc = spawn(process.execPath, ['index.js'], {
    cwd: SERVER_DIR,
    env: { ...process.env, PORT: String(EPHEMERAL_PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  proc.stdout.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });
  proc.stderr.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });

  const startedAt = Date.now();
  while (Date.now() - startedAt < 10000) {
    if (await isServerHealthy(baseUrl)) {
      return {
        baseUrl,
        stopServer: async () => {
          proc.kill();
        },
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  proc.kill();
  throw new Error(
    `تعذر تشغيل الخادم المؤقت للفحص على المنفذ ${EPHEMERAL_PORT}:\n${serverLogs}`
  );
}

async function runSmokeTest() {
  const { baseUrl, stopServer } = await resolveTargetServer();
  let superToken = '';
  let createdBookId = null;
  let tempViewerId = null;
  let isBookMovedToTrash = false;

  console.log(`\n[Smoke Test] Target API: ${baseUrl}`);

  try {
    // 1) رفض الطلبات المحمية بدون توكن (401)
    const unauthEndpoints = [
      '/api/books',
      '/api/books/trash',
      '/api/notifications',
      '/api/reports/summary',
      '/api/backup/download',
    ];
    for (const endpoint of unauthEndpoints) {
      const { response } = await timedRequest(
        `401 GET ${endpoint}`,
        `${baseUrl}${endpoint}`
      );
      assert.equal(
        response.status,
        401,
        `المسار ${endpoint} يجب أن يرفض الطلب بدون توكن بحالة 401`
      );
    }
    console.log('✓ [1/5] رفض الطلبات المحمية بدون توكن (401) ناجح.');

    // 2) تسجيل دخول superadmin
    const { response: loginRes, body: loginBody } = await timedRequest(
      'LOGIN superadmin',
      `${baseUrl}/api/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: SUPER_ADMIN_USERNAME,
          password: SUPER_ADMIN_PASSWORD,
        }),
      }
    );
    assert.equal(
      loginRes.status,
      200,
      `فشل تسجيل دخول ${SUPER_ADMIN_USERNAME}: ${loginBody?.message || loginRes.status}`
    );
    assert.ok(loginBody?.token, 'استجابة الدخول لا تحتوي على token');
    assert.equal(loginBody?.user?.role, 'super_admin');
    assert.equal(
      'password_hash' in (loginBody?.user || {}),
      false,
      'لا يجب إرجاع password_hash'
    );
    superToken = loginBody.token;
    const superHeaders = {
      Authorization: `Bearer ${superToken}`,
      'Content-Type': 'application/json',
    };
    console.log('✓ [2/5] تسجيل دخول superadmin ناجح.');

    // 3) إنشاء حساب viewer مؤقت والتحقق من رفض غير المخوّلين (403)
    const tempViewerUsername = `smoke_viewer_${Date.now()}`;
    const { response: createViewerRes, body: createViewerBody } =
      await timedRequest('CREATE temp viewer', `${baseUrl}/api/users`, {
        method: 'POST',
        headers: superHeaders,
        body: JSON.stringify({
          full_name: 'حساب فحص مشاهد',
          username: tempViewerUsername,
          password: 'Viewer@12345',
          role: 'viewer',
          permissions: {
            can_view: true,
            can_create: false,
            can_edit: false,
            can_delete: false,
            can_manage_users: false,
          },
          is_active: 1,
        }),
      });
    assert.equal(createViewerRes.status, 201, 'تعذر إنشاء مستخدم viewer للاختبار');
    tempViewerId = createViewerBody?.data?.id;

    const { response: viewerLoginRes, body: viewerLoginBody } =
      await timedRequest('LOGIN temp viewer', `${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: tempViewerUsername,
          password: 'Viewer@12345',
        }),
      });
    assert.equal(viewerLoginRes.status, 200);
    const viewerToken = viewerLoginBody.token;

    const forbiddenChecks = [
      {
        method: 'POST',
        path: '/api/books',
        body: JSON.stringify({
          title: 'كتاب غير مصرح',
          author: 'مؤلف',
          category: 'عام',
          status: 'متاح',
        }),
      },
      { method: 'GET', path: '/api/books/trash' },
      { method: 'GET', path: '/api/backup/download' },
      { method: 'GET', path: '/api/audit-logs' },
      { method: 'GET', path: '/api/settings' },
    ];
    for (const check of forbiddenChecks) {
      const { response } = await timedRequest(
        `403 ${check.method} ${check.path}`,
        `${baseUrl}${check.path}`,
        {
          method: check.method,
          headers: {
            Authorization: `Bearer ${viewerToken}`,
            ...(check.body ? { 'Content-Type': 'application/json' } : {}),
          },
          ...(check.body ? { body: check.body } : {}),
        }
      );
      assert.equal(
        response.status,
        403,
        `المسار ${check.method} ${check.path} يجب أن يرفض غير المخوّل بحالة 403`
      );
    }
    console.log('✓ [3/5] رفض المستخدمين غير المخوّلين (403) ناجح.');

    // 4) إنشاء سجل تجريبي، البحث عنه، تعديله، نقله للأرشيف، ثم حذفه تنظيفياً
    const uniqueSuffix = Date.now();
    const initialTitle = `كتاب فحص التكامل ${uniqueSuffix}`;
    const updatedTitle = `كتاب فحص التكامل المعدل ${uniqueSuffix}`;

    const { response: createRes, body: createBody } = await timedRequest(
      'CREATE test book',
      `${baseUrl}/api/books`,
      {
        method: 'POST',
        headers: superHeaders,
        body: JSON.stringify({
          title: initialTitle,
          author: 'مؤلف الفحص الآلي',
          category: 'علوم الحاسوب',
          status: 'متاح',
        }),
      }
    );
    assert.equal(createRes.status, 201, `فشل إنشاء كتاب الاختبار: ${createBody?.message}`);
    createdBookId = createBody?.data?.id;
    assert.ok(createdBookId, 'لم يتم إرجاع معرف الكتاب المنشأ');

    const { response: searchRes, body: searchBody } = await timedRequest(
      'SEARCH test book',
      `${baseUrl}/api/books?search=${encodeURIComponent(initialTitle)}`,
      { headers: { Authorization: `Bearer ${superToken}` } }
    );
    assert.equal(searchRes.status, 200);
    assert.ok(
      searchBody?.data?.some((book) => book.id === createdBookId),
      'لم يظهر الكتاب المنشأ في نتائج البحث'
    );

    const { response: updateRes, body: updateBody } = await timedRequest(
      'UPDATE test book',
      `${baseUrl}/api/books/${createdBookId}`,
      {
        method: 'PUT',
        headers: superHeaders,
        body: JSON.stringify({
          title: updatedTitle,
          author: 'مؤلف الفحص الآلي',
          category: 'علوم الحاسوب',
          status: 'معار',
        }),
      }
    );
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody?.data?.title, updatedTitle);
    assert.equal(updateBody?.data?.status, 'معار');

    const { response: softDeleteRes } = await timedRequest(
      'SOFT DELETE test book',
      `${baseUrl}/api/books/${createdBookId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${superToken}` },
      }
    );
    assert.equal(softDeleteRes.status, 200);
    isBookMovedToTrash = true;

    const { response: trashRes, body: trashBody } = await timedRequest(
      'CHECK trash bin',
      `${baseUrl}/api/books/trash`,
      { headers: { Authorization: `Bearer ${superToken}` } }
    );
    assert.equal(trashRes.status, 200);
    assert.ok(
      trashBody?.data?.some((book) => book.id === createdBookId),
      'لم يظهر الكتاب المحذوف مؤقتاً في سلة المهملات'
    );

    const { response: permDeleteRes } = await timedRequest(
      'PERMANENT DELETE cleanup',
      `${baseUrl}/api/books/${createdBookId}/permanent`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${superToken}` },
      }
    );
    assert.equal(permDeleteRes.status, 200);
    createdBookId = null;
    isBookMovedToTrash = false;
    console.log(
      '✓ [4/5] دورة السجل (إنشاء ← بحث ← تعديل ← نقل للأرشيف ← حذف تنظيفي) ناجحة.'
    );

    // 5) التحقق من استجابة /api/notifications و /api/reports/summary وقياس زمن الاستجابة
    const {
      response: notifRes,
      body: notifBody,
      elapsedMs: notifMs,
    } = await timedRequest('GET /api/notifications', `${baseUrl}/api/notifications`, {
      headers: { Authorization: `Bearer ${superToken}` },
    });
    assert.equal(notifRes.status, 200);
    assert.equal(notifBody?.success, true);
    assert.ok(Array.isArray(notifBody?.data), 'data في الإشعارات يجب أن تكون مصفوفة');
    assert.equal(typeof notifBody?.unreadCount, 'number');

    const {
      response: reportRes,
      body: reportBody,
      elapsedMs: reportMs,
    } = await timedRequest(
      'GET /api/reports/summary',
      `${baseUrl}/api/reports/summary`,
      {
        headers: { Authorization: `Bearer ${superToken}` },
      }
    );
    assert.equal(reportRes.status, 200);
    assert.equal(reportBody?.success, true);
    assert.ok(reportBody?.data?.summary, 'استجابة التقارير لا تحتوي على summary');
    assert.ok(Array.isArray(reportBody?.data?.statusDistribution));
    assert.ok(Array.isArray(reportBody?.data?.categories));
    console.log(
      `✓ [5/5] استجابة /api/notifications (${notifMs}ms) و /api/reports/summary (${reportMs}ms) سليمة.`
    );

    console.log('\n[Smoke Test] Response Times Summary:');
    console.table(timings);
    console.log('[Smoke Test] ALL CHECKS PASSED.');
  } finally {
    if (superToken) {
      if (createdBookId) {
        if (!isBookMovedToTrash) {
          await fetch(`${baseUrl}/api/books/${createdBookId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${superToken}` },
          }).catch(() => {});
        }
        await fetch(`${baseUrl}/api/books/${createdBookId}/permanent`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${superToken}` },
        }).catch(() => {});
      }
      if (tempViewerId) {
        await fetch(`${baseUrl}/api/users/${tempViewerId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${superToken}` },
        }).catch(() => {});
      }
    }
    await stopServer();
  }
}

runSmokeTest().catch((error) => {
  console.error('\n[Smoke Test] FAILED:', error);
  process.exitCode = 1;
});
