import { useEffect, useState } from 'react';
import { recordVisit } from '../lib/api';

const LAST_KNOWN_KEY = 'uchiddenhorario:last_visit_count';

// Deduplicates React StrictMode double-mount in dev so one page load = one real visit bestie.
let pageLoadVisitPromise = null;

function fetchPageLoadVisit() {
  if (!pageLoadVisitPromise) {
    pageLoadVisitPromise = recordVisit().catch((err) => {
      pageLoadVisitPromise = null;
      throw err;
    });
  }
  return pageLoadVisitPromise;
}

function readCachedCount() {
  try {
    const raw = Number.parseInt(window.localStorage.getItem(LAST_KNOWN_KEY) || '', 10);
    return Number.isFinite(raw) && raw >= 0 ? raw : null;
  } catch {
    return null;
  }
}

function saveCachedCount(count) {
  try {
    window.localStorage.setItem(LAST_KNOWN_KEY, String(count));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export function useVisitCounter() {
  const [count, setCount] = useState(() => readCachedCount());
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;

    fetchPageLoadVisit()
      .then((data) => {
        if (!active) return;
        if (Number.isInteger(data?.count)) {
          setCount(data.count);
          saveCachedCount(data.count);
          setStatus('live');
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus('offline');
      });

    return () => {
      active = false;
    };
  }, []);

  const formatted = count !== null ? String(count).padStart(6, '0') : '------';

  return { count, formatted, status };
}
