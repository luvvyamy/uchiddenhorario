import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { createSessionStore } from './sessionStore.js';
import { createVisitStore } from './visitStore.js';
import { createStatsStore } from './statsStore.js';
import { createUcClient } from './uc/client.js';
import { createRequireSession } from './middleware/requireSession.js';
import { errorHandler } from './middleware/errorHandler.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { createClientIpResolver } from './middleware/clientIp.js';
import { createRateLimiter, rateLimit } from './middleware/rateLimit.js';
import { createApiRouter } from './routes/api.js';

export function createApp(config, deps = {}) {
  const app = express();
  // No free stack fingerprint for the scanners.
  app.disable('x-powered-by');

  const sessionStore =
    deps.sessionStore ??
    createSessionStore({
      ttlMs: config.sessionTtlMs,
      maxSessions: config.maxSessions,
      sweepIntervalMs: config.sessionSweepIntervalMs,
    });

  const visitStore =
    deps.visitStore ??
    createVisitStore({
      filePath: config.visitsFilePath ?? null,
    });

  const statsStore =
    deps.statsStore ??
    createStatsStore({
      filePath: config.statsFilePath ?? null,
    });

  const ucClient =
    deps.ucClient ??
    createUcClient({
      timeoutMs: config.upstreamTimeoutMs,
      lookupCacheTtlMs: config.lookupCacheTtlMs,
    });

  const requireSession = createRequireSession(sessionStore);
  const clientIp = createClientIpResolver(config.clientIpHeader);
  const limits = config.rateLimits;
  const limiters = {
    api: createRateLimiter(limits.api),
    session: createRateLimiter(limits.session),
    sessionGlobal: createRateLimiter(limits.sessionGlobal),
    visits: createRateLimiter(limits.visits),
    events: createRateLimiter(limits.events),
  };
  const slowDown = 'Demasiadas solicitudes seguidas, espera un poquito y vuelve a intentar.';

  app.use(securityHeaders);

  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          config.allowedOrigins.includes(origin) ||
          (config.allowLocalDevOrigins && config.localDevOriginPattern.test(origin))
        ) {
          return callback(null, true);
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
    })
  );

  app.use(express.json());
  const apiLimit = rateLimit(limiters.api, { keyFn: clientIp, message: slowDown });
  app.use(
    '/api',
    // /api/health stays unlimited so the Docker healthcheck never gets 429'd
    (req, res, next) => (req.path === '/health' ? next() : apiLimit(req, res, next))
  );
  app.use(
    '/api',
    createApiRouter({
      sessionStore,
      requireSession,
      ucClient,
      visitStore,
      statsStore,
      eventLimit: rateLimit(limiters.events, { keyFn: clientIp, message: slowDown }),
      sessionLimits: [
        rateLimit(limiters.session, { keyFn: clientIp, message: slowDown }),
        rateLimit(limiters.sessionGlobal, { keyFn: () => 'everyone', message: slowDown }),
      ],
      shouldCountVisit: (req) => limiters.visits.hit(clientIp(req)).allowed,
    })
  );

  // Prod bestie mode: one container serves the built Vite shrine AND the API on the same origin.
  if (config.staticDir) {
    const indexHtml = path.join(config.staticDir, 'index.html');
    app.use(express.static(config.staticDir, { index: 'index.html', maxAge: '1h' }));
    app.get(/^(?!\/api(\/|$)).*/, (_req, res) => res.sendFile(indexHtml));
  }

  app.use(errorHandler);

  return { app, sessionStore, visitStore, statsStore };
}
