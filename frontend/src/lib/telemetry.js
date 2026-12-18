const API_BASE = import.meta.env?.VITE_API_BASE ?? 'http://localhost:8787';

const sentThisPageLoad = new Set();

// Do Not Track / Global Privacy Control on = we count nothing at all, periodt.
export function telemetryAllowed(nav = globalThis.navigator) {
  return Boolean(nav) && nav.globalPrivacyControl !== true && nav.doNotTrack !== '1';
}

// Bumps one anonymous daily counter. The event name is the whole payload: no ids, no course codes.
export function track(event) {
  if (!telemetryAllowed()) return;
  fetch(`${API_BASE}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event }),
    keepalive: true,
  }).catch(() => {
    // A lost counter bump is never worth bothering anyone about.
  });
}

export function trackOnce(event) {
  if (sentThisPageLoad.has(event)) return;
  sentThisPageLoad.add(event);
  track(event);
}
