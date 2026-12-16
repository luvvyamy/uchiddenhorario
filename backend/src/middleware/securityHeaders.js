// The boring-but-mandatory browser security headers, hand-rolled so we skip a whole dependency.
// No full CSP on purpose (the Winamp shrine loads fun stuff); frame-ancestors alone stops clickjacking.
export function securityHeaders(_req, res, next) {
  res.set({
    'Strict-Transport-Security': 'max-age=15552000',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "frame-ancestors 'none'",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cross-Origin-Opener-Policy': 'same-origin',
  });
  next();
}
