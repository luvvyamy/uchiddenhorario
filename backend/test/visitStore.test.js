import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createVisitStore } from '../src/visitStore.js';

test('visitStore persists increments across restarts and handles concurrent hits', async () => {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'uchiddenhorario-visits-'));
  const visitsFile = path.join(tmpDir, 'visits.json');

  try {
    const firstStore = createVisitStore({ filePath: visitsFile });
    assert.equal(await firstStore.getCount(), 0);

    const results = await Promise.all([
      firstStore.increment(),
      firstStore.increment(),
      firstStore.increment(),
    ]);
    await firstStore.flush();
    assert.deepEqual(results.sort((a, b) => a - b), [1, 2, 3]);

    // Simulate a brand-new server boot reading from the same persisted file.
    const reloadedStore = createVisitStore({ filePath: visitsFile });
    assert.equal(await reloadedStore.getCount(), 3);
    assert.equal(await reloadedStore.increment(), 4);
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
});
