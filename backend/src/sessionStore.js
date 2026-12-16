import crypto from 'node:crypto';

// In-memory bearer-token vault for anonymous Banner sessions -- never hits disk,
// auto-expires, and caps total entries so nobody can DoS our RAM, periodt.
export function createSessionStore({
  ttlMs = 4 * 60 * 60 * 1000,
  maxSessions = 500,
  sweepIntervalMs = 15 * 60 * 1000,
  now = () => Date.now(),
} = {}) {
  const vault = new Map();

  function sweepExpired() {
    const currentMs = now();
    for (const [token, entry] of vault) {
      if (entry.expiresAt <= currentMs) {
        vault.delete(token);
      }
    }
  }

  function create(ucSession) {
    sweepExpired();

    // Evict oldest session first (Map preserves insertion order) if our velvet rope is full.
    while (vault.size >= maxSessions) {
      const oldestToken = vault.keys().next().value;
      if (oldestToken === undefined) break;
      vault.delete(oldestToken);
    }

    const token = crypto.randomBytes(24).toString('hex');
    vault.set(token, { ucSession, expiresAt: now() + ttlMs });
    return token;
  }

  function get(token) {
    const entry = vault.get(token);
    if (!entry) return null;
    if (entry.expiresAt <= now()) {
      vault.delete(token);
      return null;
    }
    return entry.ucSession;
  }

  function size() {
    return vault.size;
  }

  const timer = sweepIntervalMs > 0 ? setInterval(sweepExpired, sweepIntervalMs) : null;
  timer?.unref?.();

  function stop() {
    if (timer) clearInterval(timer);
  }

  return { create, get, sweepExpired, size, stop, ttlMs };
}
