import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../src/middleware/rateLimit.js';
import { createClientIpResolver } from '../src/middleware/clientIp.js';

test('rate limiter allows max hits per window, then resets when the window ends', () => {
  let nowMs = 1_000;
  const limiter = createRateLimiter({ windowMs: 1_000, max: 2, now: () => nowMs });

  assert.equal(limiter.hit('a').allowed, true);
  assert.equal(limiter.hit('a').allowed, true);
  const third = limiter.hit('a');
  assert.equal(third.allowed, false);
  assert.equal(third.retryAfterMs, 1_000);

  // other clients have their own bucket
  assert.equal(limiter.hit('b').allowed, true);

  nowMs += 1_000;
  assert.equal(limiter.hit('a').allowed, true);
});

test('rate limiter keeps its memory capped no matter how many clients show up', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1, maxKeys: 3 });
  for (let i = 0; i < 50; i += 1) limiter.hit(`ip-${i}`);
  assert.ok(limiter.size() <= 3);
});

test('client IP comes from the configured header (first entry), else the socket', () => {
  const fakeReq = (headers, remoteAddress = '127.0.0.1') => ({
    get: (name) => headers[name.toLowerCase()],
    socket: { remoteAddress },
  });

  const fromHeader = createClientIpResolver('X-Real-IP');
  assert.equal(fromHeader(fakeReq({ 'x-real-ip': '203.0.113.7' })), '203.0.113.7');
  assert.equal(fromHeader(fakeReq({ 'x-real-ip': '203.0.113.7, 10.0.0.1' })), '203.0.113.7');
  assert.equal(fromHeader(fakeReq({})), '127.0.0.1');

  const noHeader = createClientIpResolver(null);
  assert.equal(noHeader(fakeReq({ 'x-real-ip': '203.0.113.7' }, '::1')), '::1');
});
