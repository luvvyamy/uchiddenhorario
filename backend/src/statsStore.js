import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

// The ONLY things we ever count. Anything else gets bounced, so nobody (us included) can sneak personal data in.
export const STAT_EVENTS = Object.freeze([
  'visit_mobile',
  'visit_desktop',
  'song_play',
  'song_30s',
  'search_ok',
  'search_empty',
  'search_error',
  'horario_add',
  'next_gif',
  'sparkles_off',
]);

const KNOWN_EVENTS = new Set(STAT_EVENTS);

function chileDay(date) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(date);
}

function sanitizeDays(raw) {
  const days = {};
  for (const [day, counts] of Object.entries(raw ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    days[day] = {};
    for (const event of STAT_EVENTS) {
      const value = counts?.[event];
      if (Number.isInteger(value) && value > 0) days[day][event] = value;
    }
  }
  return days;
}

// Anonymous telemetry: one number per event per day. No IPs, no ids, no course codes, no exact times.
export function createStatsStore({ filePath = null, now = () => new Date() } = {}) {
  let days = {};
  let loading = null;
  let writeQueue = Promise.resolve();

  function ensureLoaded() {
    if (!loading) {
      loading = filePath
        ? readFile(filePath, 'utf8')
            .then((raw) => {
              days = sanitizeDays(JSON.parse(raw)?.days);
            })
            .catch(() => {
              // Missing or corrupted file = fresh start instead of crashing the shrine.
            })
        : Promise.resolve();
    }
    return loading;
  }

  function persist() {
    if (!filePath) return Promise.resolve();
    writeQueue = writeQueue
      .then(async () => {
        await mkdir(path.dirname(filePath), { recursive: true });
        const tmpPath = `${filePath}.${process.pid}.tmp`;
        await writeFile(tmpPath, JSON.stringify({ days }, null, 2), 'utf8');
        await rename(tmpPath, filePath);
      })
      .catch(() => {
        // Keep the queue alive even if a transient filesystem hiccup happens.
      });
    return writeQueue;
  }

  return {
    // Resolves to false (and counts nothing) for events that aren't on the list.
    async record(event) {
      if (!KNOWN_EVENTS.has(event)) return false;
      await ensureLoaded();
      const day = chileDay(now());
      days[day] ??= {};
      days[day][event] = (days[day][event] ?? 0) + 1;
      await persist();
      return true;
    },

    async getDays() {
      await ensureLoaded();
      return structuredClone(days);
    },
  };
}
