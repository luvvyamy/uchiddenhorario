// TTL-bounded cache for small closed per-term Banner catalogs (campus, college, etc.)
// so filter menus load instantaneously without staying stale forever.
export function createLookupCache({ ttlMs = 6 * 60 * 60 * 1000, now = () => Date.now() } = {}) {
  const store = new Map();

  function get(key) {
    const entry = store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now()) {
      store.delete(key);
      return null;
    }
    return entry.value;
  }

  function set(key, value) {
    store.set(key, { value, expiresAt: now() + ttlMs });
  }

  function clear() {
    store.clear();
  }

  return { get, set, clear };
}
