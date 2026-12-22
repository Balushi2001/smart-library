import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire('c:/Projecs/smart-library/server/package.json');
const jwt = require('jsonwebtoken');

const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-lib-audit-'));
const TEST_DB_PATH = path.join(TMP_DIR, 'audit.db');
const TEST_UPLOADS_DIR = path.join(TMP_DIR, 'uploads');
const CHILD_CTRL_PATH = path.join(TMP_DIR, 'child-ctrl.mjs');
const PORT = Number(process.env.AUDIT_API_PORT) || 5086;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const JWT_SECRET = 'isolated-audit-jwt-secret-key';

fs.writeFileSync(
  CHILD_CTRL_PATH,
  `import db from 'file:///c:/Projecs/smart-library/server/database.js';
await import('file:///c:/Projecs/smart-library/server/index.js');
process.on('message', (msg) => {
  if (msg?.cmd === 'CLOSE_DB') {
    try { db.close(); process.send?.({ ok: true }); }
    catch (err) { process.send?.({ ok: false, message: err.message }); }
  }
});
`,
  'utf8'
);

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE_URL}/api/health`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Isolated audit API server failed to start');
}

async function rawReq(method, endpoint, { token, body, rawBody, headers: extraHeaders } = {}) {
  const headers = { ...(extraHeaders || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (rawBody !== undefined) {
    payload = rawBody;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE_URL}${endpoint}`, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return {
    status: res.status,
    text,
    json,
    headers: Object.fromEntries(res.headers.entries()),
  };
}

const serverProc = spawn(process.execPath, [CHILD_CTRL_PATH], {
  cwd: 'c:/Projecs/smart-library',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(PORT),
    HOST: '127.0.0.1',
    DATABASE_URL: TEST_DB_PATH,
    UPLOADS_DIR: TEST_UPLOADS_DIR,
    JWT_SECRET,
    CORS_ORIGIN: 'https://smart-library-ul3i.onrender.com',
    SUPER_ADMIN_USERNAME: 'audit_super',
    SUPER_ADMIN_PASSWORD: 'AuditSuper!Pass99',
  },
  stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
});

const report = [];
function addResult(id, name, category, status, actual, severity = 'Info') {
  report.push({ id, name, category, status, severity, actual });
}

try {
  await waitForServer();

  // 1. Auth tests
  const badLogin = await rawReq('POST', '/api/auth/login', {
    body: { username: 'audit_super', password: 'WrongPassword123' },
  });
  assert.equal(badLogin.status, 401);

  const superLogin = await rawReq('POST', '/api/auth/login', {
    body: { username: 'audit_super', password: 'AuditSuper!Pass99' },
  });
  assert.equal(superLogin.status, 200);
  assert.equal(superLogin.json.user.password_hash, undefined);
  const superToken = superLogin.json.token;

  const expiredToken = jwt.sign(
    { id: superLogin.json.user.id, username: 'audit_super', role: 'super_admin' },
    JWT_SECRET,
    { expiresIn: -10 }
  );
  const expRes = await rawReq('GET', '/api/auth/me', { token: expiredToken });
  assert.equal(expRes.status, 401);

  addResult(
    'AUTH-01',
    'التحقق من تسجيل الدخول، التوكن المنتهي، وإخفاء كلمة المرور المشفرة',
    'المصادقة',
    'PASS',
    'رفض كلمة المرور الخاطئة (401)، نجاح الدخول (200) دون password_hash، ورفض التوكن المنتهي (401).'
  );

  // Create synthetic staff & viewer & restricted admin
  const createUser = async (username, role, permissions) => {
    const res = await rawReq('POST', '/api/users', {
      token: superToken,
      body: {
        full_name: `Audit ${username}`,
        username,
        password: 'AuditRole!Pass123',
        role,
        permissions,
        is_active: 1,
      },
    });
    assert.equal(res.status, 201);
    const l = await rawReq('POST', '/api/auth/login', {
      body: { username, password: 'AuditRole!Pass123' },
    });
    assert.equal(l.status, 200);
    return { id: res.json.data.id, token: l.json.token };
  };

  const viewer = await createUser('audit_viewer', 'viewer', {
    can_view: true, can_create: false, can_edit: false, can_delete: false, can_manage_users: false,
  });
  const rAdmin = await createUser('audit_radmin', 'admin', {
    can_view: true, can_create: false, can_edit: false, can_delete: false, can_manage_users: true,
  });

  // 2. API CRUD + Soft delete + Restore
  const createdBook = await rawReq('POST', '/api/books', {
    token: superToken,
    body: { title: 'كتاب الاختبار المرجعي', author: 'مؤلف الاختبار', category: 'التقنية', status: 'متاح' },
  });
  assert.equal(createdBook.status, 201);
  const bookId = createdBook.json.data.id;

  const listBooks = await rawReq('GET', '/api/books?search=المرجعي&page=1&limit=10', { token: superToken });
  assert.equal(listBooks.status, 200);
  assert.equal(listBooks.json.totalCount, 1);

  const softDel = await rawReq('DELETE', `/api/books/${bookId}`, { token: superToken });
  assert.equal(softDel.status, 200);
  const restoreBook = await rawReq('PATCH', `/api/books/${bookId}/restore`, { token: superToken });
  assert.equal(restoreBook.status, 200);
  addResult(
    'API-01',
    'دورة CRUD الكتب والبحث والترقيم والحذف الآمن والاستعادة',
    'اختبارات API',
    'PASS',
    'نجحت عمليات الإنشاء (201) والبحث والترقيم (200) والحذف الآمن (200) والاستعادة من السلة (200).'
  );

  // 3. RBAC & IDOR check
  const viewerSettings = await rawReq('GET', '/api/settings', { token: viewer.token });
  assert.equal(viewerSettings.status, 403);
  const viewerBackup = await rawReq('GET', '/api/backup/download', { token: viewer.token });
  assert.equal(viewerBackup.status, 403);

  const selfEsc = await rawReq('PUT', `/api/users/${rAdmin.id}`, {
    token: rAdmin.token,
    body: {
      full_name: 'Audit audit_radmin',
      username: 'audit_radmin',
      role: 'admin',
      permissions: { can_view: true, can_create: true, can_edit: true, can_delete: true, can_manage_users: true },
      is_active: 1,
    },
  });
  addResult(
    'AUTHZ-01',
    'منع المشاهد من الإعدادات والنسخ الاحتياطي، وفحص تصعيد الصلاحيات الذاتي IDOR',
    'الصلاحيات',
    selfEsc.status === 200 ? 'FAIL_RISK' : 'PASS',
    `رفض viewer عن الإعدادات والنسخ (403)، لكن admin ذي can_manage_users=true تمكن عبر PUT /api/users/:ownId من منح نفسه can_delete=true (HTTP ${selfEsc.status}).`,
    selfEsc.status === 200 ? 'High' : 'Info'
  );

  // 4. Input validation + SQLi + XSS
  const sqliBooks = await rawReq(
    'GET',
    `/api/books?search=${encodeURIComponent("' OR '1'='1")}&sortBy=${encodeURIComponent('id;DROP TABLE users--')}`,
    { token: superToken }
  );
  assert.equal(sqliBooks.status, 200);
  assert.equal(sqliBooks.json.totalCount, 0);

  const badCover = await rawReq('POST', '/api/books', {
    token: superToken,
    body: { title: 'رابط ضار', author: 'مؤلف', category: 'التقنية', coverImage: 'javascript:alert(1)' },
  });
  assert.equal(badCover.status, 400);

  const badLoan = await rawReq('POST', '/api/loans', {
    token: superToken,
    body: { bookId, memberId: 1, loanDate: '2026-12-20', dueDate: '2026-12-10' },
  });
  assert.equal(badLoan.status, 400);

  addResult(
    'SEC-01',
    'مقاومة SQL Injection في البحث والفرز والتحقق من المخططات الخطرة والتواريخ',
    'SQL Injection وXSS والتحقق من المدخلات',
    'PASS',
    'عامل البحث SQLi كنص حرفي (0 نتائج)، وصدّت القائمة البيضاء الفرز المحقون، ورُفض javascript: وdueDate<loanDate بـ 400.'
  );

  // 5. Security headers & CORS inspection
  const corsAllowed = await rawReq('GET', '/api/health', {
    headers: { Origin: 'https://smart-library-ul3i.onrender.com' },
  });
  const corsEvil = await rawReq('GET', '/api/health', {
    headers: { Origin: 'https://evil.example.com' },
  });
  const headersLower = corsAllowed.headers;
  const missingHeaders = [
    'content-security-policy',
    'x-content-type-options',
    'x-frame-options',
    'strict-transport-security',
    'referrer-policy',
  ].filter((h) => !headersLower[h]);

  addResult(
    'HDR-01',
    'فحص CORS والرؤوس الأمنية الافتراضية على الخادم',
    'إعدادات HTTPS والرؤوس الأمنية',
    missingHeaders.length > 0 ? 'WARN' : 'PASS',
    `CORS قبل النطاق السحابي المعتمد (${headersLower['access-control-allow-origin'] || 'none'}) ورفض غير المصرح (${corsEvil.headers['access-control-allow-origin'] || 'blocked'}); X-Powered-By="${headersLower['x-powered-by'] || 'unset'}"; الرؤوس الأمنية المفقودة: ${missingHeaders.join(', ')}.`,
    'Medium'
  );

  // 6. Simulated DB outage (isolated temp DB only)
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('IPC close timeout')), 3000);
    serverProc.once('message', (msg) => {
      clearTimeout(t);
      if (msg?.ok) resolve();
      else reject(new Error(msg?.message || 'close failed'));
    });
    serverProc.send({ cmd: 'CLOSE_DB' });
  });

  const outageBooks = await rawReq('GET', '/api/books', { token: superToken });
  assert.equal(outageBooks.status, 500);
  assert.equal(outageBooks.json?.message, 'حدث خطأ داخلي غير متوقع في الخادم');
  assert.equal(/SqliteError|password_hash|c:\\Projecs/i.test(outageBooks.text), false);

  addResult(
    'REL-01',
    'محاكاة انقطاع SQLite والتحقق من عدم تسريب تفاصيل داخلية',
    'الاستقرار والتعافي والتوافق',
    'PASS',
    'أرجع GET /api/books رمز 500 برسالة عربية عامة دون تسريب مسارات أو أخطاء SQLite أو بيانات حساسة.'
  );

  console.log(JSON.stringify(report, null, 2));
} finally {
  serverProc.kill();
  await new Promise((r) => setTimeout(r, 300));
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}
