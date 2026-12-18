import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStatsStore } from '../src/statsStore.js';

test('statsStore counts allowlisted events per Chile day, persists them, and bounces everything else', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'uchiddenhorario-stats-'));
  const filePath = path.join(dir, 'stats.json');
  // 01:30 UTC is still the previous evening in Chile
  const now = () => new Date('2026-12-19T01:30:00Z');

  try {
    const store = createStatsStore({ filePath, now });
    await Promise.all([store.record('song_play'), store.record('song_play'), store.record('horario_add')]);
    assert.equal(await store.record('IIC2133'), false);
    assert.equal(await store.record('__proto__'), false);
    assert.equal(await store.record({ ip: '198.51.100.1' }), false);

    const expected = { '2026-12-18': { song_play: 2, horario_add: 1 } };
    assert.deepEqual(await store.getDays(), expected);
    assert.deepEqual(JSON.parse(await readFile(filePath, 'utf8')), { days: expected });

    const reloaded = createStatsStore({ filePath, now });
    await Promise.all([reloaded.record('song_play'), reloaded.record('song_play')]);
    assert.equal((await reloaded.getDays())['2026-12-18'].song_play, 4);

    await writeFile(filePath, 'aqua cried on this file');
    assert.deepEqual(await createStatsStore({ filePath, now }).getDays(), {});
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
