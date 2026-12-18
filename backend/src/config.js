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
    // Dev only: in prod the frontend is same-origin, so random localhost pages get no CORS pass.
    localDevOriginPattern: /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/,
    allowLocalDevOrigins: env.NODE_ENV !== 'production',
    // Header Caddy puts the real client IP in (see deploy/Caddyfile). Unset = use the socket address.
    clientIpHeader: env.CLIENT_IP_HEADER?.trim() || null,
    // Per client IP unless noted. Generous on purpose: a whole campus can share one NAT IP.
    rateLimits: {
      api: { windowMs: 5 * MINUTE_MS, max: 600 },
      // every new session costs two requests to UC's Banner, so it gets its own tighter bucket...
      session: { windowMs: 10 * MINUTE_MS, max: 30 },
      // ...plus one for everyone combined, so no swarm can make us hammer registration9.uc.cl
      sessionGlobal: { windowMs: MINUTE_MS, max: 120 },
      // one hit-counter bump per IP per window; extra POSTs just get the current count back
      visits: { windowMs: 6 * HOUR_MS, max: 1 },
      // anonymous telemetry bumps
      events: { windowMs: 5 * MINUTE_MS, max: 120 },
    },
    sessionTtlMs: 4 * HOUR_MS,
    sessionSweepIntervalMs: 15 * MINUTE_MS,
    maxSessions: 500,
    lookupCacheTtlMs: 6 * HOUR_MS,
    upstreamTimeoutMs: 15_000,
    visitsFilePath: env.VISITS_FILE
      ? path.resolve(env.VISITS_FILE)
      : path.resolve(process.cwd(), 'data', 'visits.json'),
    statsFilePath: env.STATS_FILE
      ? path.resolve(env.STATS_FILE)
      : path.resolve(process.cwd(), 'data', 'stats.json'),
    // Set in the Docker image so Express also serves frontend/dist (unset in dev, Vite does that job).
    staticDir: env.STATIC_DIR ? path.resolve(env.STATIC_DIR) : null,
  };
}
