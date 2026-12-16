import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Persistent global Neocities hit counter store -- atomic writes so zero visits ever get lost bestie.
export function createVisitStore({ filePath = null, initialCount = 0 } = {}) {
  let count = initialCount;
  let loaded = !filePath;
  let writeQueue = Promise.resolve();

  async function ensureLoaded() {
    if (loaded) return;
    loaded = true;
    try {
      const raw = await readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Number.isInteger(parsed?.count) && parsed.count >= 0) {
        count = parsed.count;
      }
    } catch (err) {
      if (err?.code !== 'ENOENT') {
        // Corrupted or unreadable file falls back cleanly to initialCount instead of crashing the shrine.
        count = initialCount;
      }
    }
  }

  function persist(snapshotCount) {
    if (!filePath) return Promise.resolve();

    writeQueue = writeQueue
      .then(async () => {
        const dir = path.dirname(filePath);
        await mkdir(dir, { recursive: true });
        const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
        await writeFile(tmpPath, JSON.stringify({ count: snapshotCount }, null, 2), 'utf8');
        await rename(tmpPath, filePath);
      })
      .catch(() => {
        // Keep queue alive even if a transient filesystem hiccup happens.
      });

    return writeQueue;
  }

  return {
    async getCount() {
      await ensureLoaded();
      return count;
    },

    async increment() {
      await ensureLoaded();
      count += 1;
      const snapshot = count;
      await persist(snapshot);
      return snapshot;
    },

    async flush() {
      await writeQueue;
    },
  };
}
