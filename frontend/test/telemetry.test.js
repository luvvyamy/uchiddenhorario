import test from 'node:test';
import assert from 'node:assert/strict';
import { telemetryAllowed, trackOnce } from '../src/lib/telemetry.js';

test('telemetry respects Do Not Track and Global Privacy Control', () => {
  assert.equal(telemetryAllowed({}), true);
  assert.equal(telemetryAllowed({ doNotTrack: 'unspecified' }), true);
  assert.equal(telemetryAllowed({ doNotTrack: '1' }), false);
  assert.equal(telemetryAllowed({ globalPrivacyControl: true }), false);
});

test('trackOnce sends only the event name, once per page load', (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => ({ ok: true }));
  trackOnce('song_play');
  trackOnce('song_play');
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.deepEqual(JSON.parse(fetchMock.mock.calls[0].arguments[1].body), { event: 'song_play' });
});
