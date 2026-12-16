import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { createSessionStore } from './sessionStore.js';
import { createVisitStore } from './visitStore.js';
import { createUcClient } from './uc/client.js';
import { createRequireSession } from './middleware/requireSession.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/api.js';

export function createApp(config, deps = {}) {
  const app = express();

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

  const ucClient =
    deps.ucClient ??
    createUcClient({
      timeoutMs: config.upstreamTimeoutMs,
      lookupCacheTtlMs: config.lookupCacheTtlMs,
    });

  const requireSession = createRequireSession(sessionStore);

  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          config.allowedOrigins.includes(origin) ||
          config.localDevOriginPattern.test(origin)
        ) {
          return callback(null, true);
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
    })
  );

  app.use(express.json());
  app.use('/api', createApiRouter({ sessionStore, requireSession, ucClient, visitStore }));

  // Prod bestie mode: one container serves the built Vite shrine AND the API on the same origin.
  if (config.staticDir) {
    const indexHtml = path.join(config.staticDir, 'index.html');
    app.use(express.static(config.staticDir, { index: 'index.html', maxAge: '1h' }));
    app.get(/^(?!\/api(\/|$)).*/, (_req, res) => res.sendFile(indexHtml));
  }

  app.use(errorHandler);

  return { app, sessionStore, visitStore };
}
