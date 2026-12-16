import { AuthExpiredError, UpstreamTimeoutError } from '../uc/errors.js';

// Centralized Express error catcher so route handlers stay clean, skinny, and unbothered.
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AuthExpiredError) {
    return res.status(401).json({ error: 'auth_expired', message: err.message });
  }

  if (err instanceof UpstreamTimeoutError) {
    return res.status(504).json({ error: 'upstream_timeout', message: err.message });
  }

  if (err?.message?.includes('not allowed by CORS')) {
    return res.status(403).json({ error: 'cors_forbidden', message: err.message });
  }

  console.error('[uchiddenhorario] upstream drama caught:', err);
  return res.status(502).json({
    error: 'upstream_error',
    message: 'Failed to reach UC registration',
  });
}
