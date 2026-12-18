import { Router } from 'express';
import { parseSearchRequestQuery } from '../uc/searchParams.js';

// Wraps async route handlers cleanly so rejected promises flow straight into errorHandler.
function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function requireTermParam(req, res) {
  const term = req.query.term ? String(req.query.term).trim() : '';
  if (!term) {
    res.status(400).json({ error: 'term is required' });
    return null;
  }
  return term;
}

export function createApiRouter({
  sessionStore,
  requireSession,
  ucClient,
  visitStore,
  statsStore,
  eventLimit,
  sessionLimits = [],
  shouldCountVisit = () => true,
}) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public 1998 Neocities global hit counter -- works even if Banner UC is taking a nap.
  router.get(
    '/visits',
    asyncRoute(async (_req, res) => {
      const count = await visitStore.getCount();
      res.json({ count });
    })
  );

  router.post(
    '/visits',
    asyncRoute(async (req, res) => {
      // Refresh-spamming (or a curl loop) gets the current count back instead of pumping the counter.
      const count = shouldCountVisit(req) ? await visitStore.increment() : await visitStore.getCount();
      res.json({ count });
    })
  );

  // Anonymous daily counters. Nothing reads them back over HTTP: they live in STATS_FILE on the server.
  router.post(
    '/events',
    eventLimit,
    asyncRoute(async (req, res) => {
      const counted = await statsStore.record(req.body?.event);
      if (!counted) return res.status(400).json({ error: 'unknown event' });
      res.status(204).end();
    })
  );

  const handleCreateSession = asyncRoute(async (_req, res) => {
    const ucSession = await ucClient.createAnonymousUcSession();
    const token = sessionStore.create(ucSession);
    res.json({ token, expiresInMs: sessionStore.ttlMs, anonymous: true });
  });

  router.post('/session', ...sessionLimits, handleCreateSession);
  // Backward-compatible alias for older clients; still strictly anonymous, zero UC credentials.
  router.post('/login', ...sessionLimits, handleCreateSession);

  router.get(
    '/search',
    requireSession,
    asyncRoute(async (req, res) => {
      const parsed = parseSearchRequestQuery(req.query);
      if (!parsed.term) {
        return res.status(400).json({ error: 'term is required' });
      }

      const result = await ucClient.searchCourse({
        ...parsed,
        session: req.ucSession,
      });
      res.json(result);
    })
  );

  router.get(
    '/filters',
    requireSession,
    asyncRoute(async (req, res) => {
      const term = requireTermParam(req, res);
      if (!term) return;
      const options = await ucClient.getFilterOptions(term, req.ucSession);
      res.json(options);
    })
  );

  router.get(
    '/instructors',
    requireSession,
    asyncRoute(async (req, res) => {
      const term = requireTermParam(req, res);
      if (!term) return;
      const query = req.query.q ? String(req.query.q) : '';
      const results = await ucClient.searchInstructors(query, term, req.ucSession);
      res.json(results);
    })
  );

  router.get(
    '/subject-course-combos',
    requireSession,
    asyncRoute(async (req, res) => {
      const term = requireTermParam(req, res);
      if (!term) return;
      const query = req.query.q ? String(req.query.q) : '';
      const results = await ucClient.searchSubjectCourseCombos(query, term, req.ucSession);
      res.json(results);
    })
  );

  return router;
}
