// Guards authenticated routes by resolving the opaque bearer token into req.ucSession.
export function createRequireSession(sessionStore) {
  return function requireSession(req, res, next) {
    const authHeader = req.get('Authorization');
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!bearerToken) {
      return res.status(401).json({
        error: 'session_required',
        message: 'Create an anonymous UC search session first',
      });
    }

    const ucSession = sessionStore.get(bearerToken);
    if (!ucSession) {
      return res.status(401).json({
        error: 'session_expired',
        message: 'Anonymous UC search session expired; create a new session',
      });
    }

    req.ucSession = ucSession;
    next();
  };
}
