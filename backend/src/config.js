import path from 'node:path';

// Central config bestie -- all knobs in ONE slay spot instead of scattered magic numbers.
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export function loadConfig(env = process.env) {
  const allowedOrigins = (env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    port: Number(env.PORT ?? 8787),
    allowedOrigins,
    // Vite hops to 5174/5175/... whenever a zombie server squats on 5173, so we let any localhost port slay.
    localDevOriginPattern: /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/,
    sessionTtlMs: 4 * HOUR_MS,
    sessionSweepIntervalMs: 15 * MINUTE_MS,
    maxSessions: 500,
    lookupCacheTtlMs: 6 * HOUR_MS,
    upstreamTimeoutMs: 15_000,
    visitsFilePath: env.VISITS_FILE
      ? path.resolve(env.VISITS_FILE)
      : path.resolve(process.cwd(), 'data', 'visits.json'),
    // Set in the Docker image so Express also serves frontend/dist (unset in dev, Vite does that job).
    staticDir: env.STATIC_DIR ? path.resolve(env.STATIC_DIR) : null,
  };
}
