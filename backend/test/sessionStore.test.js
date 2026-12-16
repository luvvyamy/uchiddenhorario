import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionStore } from '../src/sessionStore.js';
import { createLookupCache } from '../src/uc/lookupCache.js';

test('sessionStore expires sessions after TTL and evicts oldest past maxSessions', () => {
  let clock = 1_000;
  const store = createSessionStore({
    ttlMs: 500,
    maxSessions: 2,
    sweepIntervalMs: 0,
    now: () => clock,
  });

  const t1 = store.create({ id: 1 });
  const t2 = store.create({ id: 2 });
  assert.equal(store.size(), 2);

  // Adding a 3rd evicts t1 (oldest).
  const t3 = store.create({ id: 3 });
  assert.equal(store.size(), 2);
  assert.equal(store.get(t1), null);
  assert.deepEqual(store.get(t2), { id: 2 });
  assert.deepEqual(store.get(t3), { id: 3 });

  // Advancing past TTL expires remaining sessions.
  clock += 600;
  assert.equal(store.get(t2), null);
  assert.equal(store.get(t3), null);
  assert.equal(store.size(), 0);
  store.stop();
});

test('lookupCache respects TTL expiration', () => {
  let clock = 10_000;
  const cache = createLookupCache({ ttlMs: 1_000, now: () => clock });
  cache.set('202720', { campus: [{ code: 'SJ', description: 'San Joaquín' }] });

  assert.ok(cache.get('202720'));
  clock += 1_500;
  assert.equal(cache.get('202720'), null);
});
