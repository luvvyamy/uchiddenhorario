import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { AuthExpiredError } from '../src/uc/errors.js';

test('Express app serves /api/health, /api/session, auth guards, and /api/search end-to-end', async () => {
  const mockUcClient = {
    async createAnonymousUcSession() {
      return { cookies: { JSESSIONID: 'mock-id' }, jsessionId: 'mock-id', uniqueSessionId: 'nwsef-mock' };
    },
    async searchCourse({ subjectCourse, term }) {
      if (subjectCourse === 'EXPIRED') throw new AuthExpiredError();
      return { success: true, totalCount: 1, sections: [{ nrc: '99999', subjectCourse, term }] };
    },
    async getFilterOptions() {
      return { campus: [{ code: 'SJ', description: 'San Joaquín' }] };
    },
    async searchInstructors() {
      return [];
    },
    async searchSubjectCourseCombos() {
      return [];
    },
  };

  const config = { ...loadConfig({}), sessionSweepIntervalMs: 0, visitsFilePath: null, statsFilePath: null };
  const { app, sessionStore, statsStore } = createApp(config, { ucClient: mockUcClient });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { ok: true });

    const visitsStartRes = await fetch(`${base}/api/visits`);
    assert.equal(visitsStartRes.status, 200);
    assert.deepEqual(await visitsStartRes.json(), { count: 0 });

    const visitHitRes = await fetch(`${base}/api/visits`, { method: 'POST' });
    assert.equal(visitHitRes.status, 200);
    assert.deepEqual(await visitHitRes.json(), { count: 1 });

    const visitsAfterRes = await fetch(`${base}/api/visits`);
    assert.equal(visitsAfterRes.status, 200);
    assert.deepEqual(await visitsAfterRes.json(), { count: 1 });

    const sendEvent = (event) =>
      fetch(`${base}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event }),
      });
    assert.equal((await sendEvent('song_play')).status, 204);
    assert.equal((await sendEvent('IIC2133')).status, 400);
    assert.deepEqual(Object.values(await statsStore.getDays()), [{ song_play: 1 }]);
    assert.equal((await fetch(`${base}/api/events`)).status, 404);

    const unauthRes = await fetch(`${base}/api/search?term=202720`);
    assert.equal(unauthRes.status, 401);

    const sessionRes = await fetch(`${base}/api/session`, { method: 'POST' });
    assert.equal(sessionRes.status, 200);
    const { token, anonymous } = await sessionRes.json();
    assert.ok(token);
    assert.equal(anonymous, true);

    const missingTermRes = await fetch(`${base}/api/search`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(missingTermRes.status, 400);

    const okRes = await fetch(`${base}/api/search?term=202720&subjectCourse=iic2133`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.sections[0].subjectCourse, 'IIC2133');

    const expiredRes = await fetch(`${base}/api/search?term=202720&subjectCourse=EXPIRED`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(expiredRes.status, 401);
  } finally {
    sessionStore.stop();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('With STATIC_DIR set, the app serves the built frontend + SPA fallback without eating /api', async () => {
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises');
  const os = await import('node:os');
  const path = await import('node:path');
  const dir = await mkdtemp(path.join(os.tmpdir(), 'uchh-static-'));
  await writeFile(path.join(dir, 'index.html'), '<!doctype html><title>shrine</title>');
  await writeFile(path.join(dir, 'app.js'), 'console.log("slay")');

  const config = { ...loadConfig({ STATIC_DIR: dir }), sessionSweepIntervalMs: 0, visitsFilePath: null, statsFilePath: null };
  const { app, sessionStore } = createApp(config, { ucClient: {} });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const base = `http://127.0.0.1:${server.address().port}`;

    const rootRes = await fetch(`${base}/`);
    assert.equal(rootRes.status, 200);
    assert.match(await rootRes.text(), /shrine/);

    const assetRes = await fetch(`${base}/app.js`);
    assert.equal(assetRes.status, 200);
    assert.match(await assetRes.text(), /slay/);

    const deepRes = await fetch(`${base}/some/client/route`);
    assert.equal(deepRes.status, 200);
    assert.match(await deepRes.text(), /shrine/);

    const healthRes = await fetch(`${base}/api/health`);
    assert.deepEqual(await healthRes.json(), { ok: true });

    const missingApiRes = await fetch(`${base}/api/definitely-not-a-route`);
    assert.equal(missingApiRes.status, 404);
  } finally {
    sessionStore.stop();
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});

test('Hardening: security headers, no x-powered-by, rate limits, spam-proof visits, prod CORS', async () => {
  const mockUcClient = {
    async createAnonymousUcSession() {
      return { cookies: {}, jsessionId: 'mock-id', uniqueSessionId: 'nwsef-mock' };
    },
  };

  const base = loadConfig({ NODE_ENV: 'production', CORS_ORIGIN: 'https://shrine.example', CLIENT_IP_HEADER: 'x-real-ip' });
  const config = {
    ...base,
    sessionSweepIntervalMs: 0,
    visitsFilePath: null, statsFilePath: null,
    rateLimits: {
      ...base.rateLimits,
      session: { windowMs: 60_000, max: 2 },
      sessionGlobal: { windowMs: 60_000, max: 3 },
    },
  };
  const { app, sessionStore } = createApp(config, { ucClient: mockUcClient });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const from = (ip, extra = {}) => ({ headers: { 'X-Real-IP': ip, ...extra } });

  try {
    const url = `http://127.0.0.1:${server.address().port}`;

    const health = await fetch(`${url}/api/health`);
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.match(health.headers.get('strict-transport-security'), /max-age=/);

    // visits: first POST from an IP counts, the refresh spam after it doesn't
    const post = (ip) => fetch(`${url}/api/visits`, { method: 'POST', ...from(ip) }).then((r) => r.json());
    assert.deepEqual(await post('198.51.100.1'), { count: 1 });
    assert.deepEqual(await post('198.51.100.1'), { count: 1 });
    assert.deepEqual(await post('198.51.100.1'), { count: 1 });
    assert.deepEqual(await post('198.51.100.2'), { count: 2 });

    // sessions: 2 per IP, then 429 with Retry-After; the global cap (3) stops a swarm of IPs too
    const session = (ip) => fetch(`${url}/api/session`, { method: 'POST', ...from(ip) });
    assert.equal((await session('192.0.2.1')).status, 200);
    assert.equal((await session('192.0.2.1')).status, 200);
    const limited = await session('192.0.2.1');
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get('retry-after')) > 0);
    assert.equal((await limited.json()).error, 'rate_limited');
    assert.equal((await session('192.0.2.2')).status, 200);
    assert.equal((await session('192.0.2.3')).status, 429); // everyone's bucket is full now

    // prod CORS: the real origin passes, a random localhost page doesn't
    const okOrigin = await fetch(`${url}/api/health`, { headers: { Origin: 'https://shrine.example' } });
    assert.equal(okOrigin.headers.get('access-control-allow-origin'), 'https://shrine.example');
    const localhost = await fetch(`${url}/api/health`, { headers: { Origin: 'http://localhost:3000' } });
    assert.equal(localhost.status, 403);
  } finally {
    sessionStore.stop();
    await new Promise((resolve) => server.close(resolve));
  }
});
