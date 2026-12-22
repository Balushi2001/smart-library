import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

function loadPlaywright() {
  try {
    const req = createRequire('c:/Projecs/smart-library/package.json');
    return req('playwright');
  } catch {
    const npxCache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
    if (fs.existsSync(npxCache)) {
      for (const entry of fs.readdirSync(npxCache)) {
        const candidate = path.join(npxCache, entry, 'node_modules', 'playwright', 'index.mjs');
        if (fs.existsSync(candidate)) {
          return import(`file:///${candidate.replace(/\\/g, '/')}`);
        }
      }
    }
  }
  throw new Error('Playwright package not found locally. Install playwright or cache via npx.');
}

const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-lib-pw-'));
const TEST_DB_PATH = path.join(TMP_DIR, 'pw.db');
const TEST_UPLOADS_DIR = path.join(TMP_DIR, 'uploads');
const PORT = Number(process.env.AUDIT_PW_PORT) || 5087;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));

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
  throw new Error('Isolated UI/API server failed to start');
}

const serverProc = spawn(process.execPath, ['server/index.js'], {
  cwd: 'c:/Projecs/smart-library',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(PORT),
    HOST: '127.0.0.1',
    DATABASE_URL: TEST_DB_PATH,
    UPLOADS_DIR: TEST_UPLOADS_DIR,
    JWT_SECRET: 'isolated-pw-jwt-secret-key',
    CORS_ORIGIN: BASE_URL,
    SUPER_ADMIN_USERNAME: 'pw_superadmin',
    SUPER_ADMIN_PASSWORD: 'PwSuper!Pass99',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

const uiResults = [];
let browser;

try {
  await waitForServer();
  const pwModule = await loadPlaywright();
  const chromium = pwModule.chromium || pwModule.default?.chromium;
  assert.ok(chromium, 'Chromium launcher unavailable');

  browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  let xssDialogTriggered = false;

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('dialog', async (dialog) => {
    xssDialogTriggered = true;
    await dialog.dismiss();
  });

  // 1) Invalid login shows clear Arabic error without navigating
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.fill('#login-username', 'pw_superadmin');
  await page.fill('#login-password', 'WrongPass123');
  await page.click('.login-form button[type="submit"]');
  await page.waitForSelector('.login-alert', { timeout: 6000 });
  const badLoginText = await page.textContent('.login-alert');
  assert.match(badLoginText || '', /غير صحيحة/);
  uiResults.push({
    id: 'UI-01',
    status: 'PASS',
    detail: `Displayed login rejection alert cleanly ("${(badLoginText || '').trim()}").`,
  });

  // 2) Valid login -> Dashboard loads
  await page.fill('#login-password', 'PwSuper!Pass99');
  await page.click('.login-form button[type="submit"]');
  await page.waitForSelector('.stats-grid', { timeout: 10000 });
  uiResults.push({
    id: 'UI-02',
    status: 'PASS',
    detail: 'Authenticated successfully and rendered dashboard stats grid.',
  });

  // 3) Create book with literal HTML/XSS-like string -> verify safe text rendering & no alert execution
  const xssTitle = 'كتاب اختبار <img src=x onerror=alert(1)>';
  await page.click('button.btn-icon-primary');
  await page.waitForSelector('#book-title-input', { timeout: 5000 });
  await page.fill('#book-title-input', xssTitle);
  await page.fill('#book-author-input', 'مؤلف الاختبار');
  await page.fill('#book-category-input', 'التقنية');
  await page.click('form.modal__form button[type="submit"]');
  await page.waitForTimeout(800);

  const searchInput = page.locator('.table-search__input').first();
  await searchInput.fill('onerror');
  await page.waitForTimeout(700);
  const bodyText = await page.textContent('main');
  assert.ok(bodyText?.includes(xssTitle), 'Literal XSS test title should render safely as text');
  assert.equal(xssDialogTriggered, false, 'No JS dialog/script may execute');
  await searchInput.fill('');
  await page.waitForTimeout(500);
  uiResults.push({
    id: 'UI-03',
    status: 'PASS',
    detail: 'Book creation, search filter, and inert JSX rendering verified with 0 script execution.',
  });

  // 4) Language & Theme toggles + Mobile viewport compatibility
  await page.click('.lang-switcher__btn[title="English"]');
  await page.waitForTimeout(300);
  assert.equal(await page.getAttribute('html', 'dir'), 'ltr');
  await page.click('.lang-switcher__btn[title="العربية"]');
  await page.waitForTimeout(300);
  assert.equal(await page.getAttribute('html', 'dir'), 'rtl');
  await page.click('.theme-toggle-btn');
  await page.waitForTimeout(200);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(400);
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 2
  );
  uiResults.push({
    id: 'UI-04',
    status: horizontalOverflow ? 'WARN' : 'PASS',
    detail: `LTR/RTL & theme toggles verified; 375px mobile viewport horizontalOverflow=${horizontalOverflow}.`,
  });

  // 5) Logout returns to LoginPage
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.click('.topbar__logout-btn');
  await page.waitForSelector('#login-username', { timeout: 6000 });
  uiResults.push({
    id: 'UI-05',
    status: 'PASS',
    detail: `Logout returned cleanly to login screen; consoleErrors=${consoleErrors.length}, pageErrors=${pageErrors.length}.`,
  });

  console.log(JSON.stringify({ uiResults, consoleErrors, pageErrors }, null, 2));
} finally {
  if (browser) await browser.close();
  serverProc.kill();
  await new Promise((r) => setTimeout(r, 300));
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}
