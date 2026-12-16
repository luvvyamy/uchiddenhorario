// Tiny in-memory fixed-window rate limiter -- no deps, bounded RAM, one Node process is all we run bestie.
export function createRateLimiter({
  windowMs,
  max,
  maxKeys = 10_000,
  now = () => Date.now(),
} = {}) {
  if (!(windowMs > 0) || !(max > 0)) {
    throw new Error('createRateLimiter needs a positive windowMs and max');
  }

  const buckets = new Map();

  function sweep(currentMs) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= currentMs) buckets.delete(key);
    }
  }

  // Counts one hit for `key` and says whether it's still inside the limit.
  function hit(key) {
    const currentMs = now();
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= currentMs) {
      if (!bucket && buckets.size >= maxKeys) {
        sweep(currentMs);
        // Still full of live buckets? Drop the oldest one (Map keeps insertion order) so RAM stays capped.
        if (buckets.size >= maxKeys) buckets.delete(buckets.keys().next().value);
      }
      bucket = { count: 0, resetAt: currentMs + windowMs };
      buckets.delete(key);
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    return {
      allowed: bucket.count <= max,
      remaining: Math.max(0, max - bucket.count),
      retryAfterMs: Math.max(0, bucket.resetAt - currentMs),
    };
  }

  return { hit, size: () => buckets.size, windowMs, max };
}

// Express middleware: 429s once a client (or everyone, with keyFn returning one constant) goes over the limit.
export function rateLimit(limiter, { keyFn, message = 'Too many requests, slow down bestie' }) {
  return function rateLimitMiddleware(req, res, next) {
    const { allowed, remaining, retryAfterMs } = limiter.hit(keyFn(req));
    res.set('RateLimit-Limit', String(limiter.max));
    res.set('RateLimit-Remaining', String(remaining));

    if (allowed) return next();

    res.set('Retry-After', String(Math.ceil(retryAfterMs / 1000)));
    return res.status(429).json({ error: 'rate_limited', message });
  };
}
