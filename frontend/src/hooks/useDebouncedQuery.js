import { useCallback, useEffect, useRef, useState } from 'react';

// Shared debounced async lookup hook with BOTH AbortController AND requestId guards --
// eliminates race conditions and late-response popups across every typeahead.
export function useDebouncedQuery({ query, enabled, minLength = 2, delayMs = 250, fetcher }) {
  const [results, setResults] = useState([]);
  const requestIdRef = useRef(0);
  const abortRef = useRef(null);
  const skipNextRef = useRef(false);

  const cancelInflight = useCallback(() => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const clear = useCallback(() => {
    cancelInflight();
    setResults([]);
  }, [cancelInflight]);

  const suppressNext = useCallback(() => {
    skipNextRef.current = true;
    clear();
  }, [clear]);

  useEffect(() => {
    if (skipNextRef.current) {
      skipNextRef.current = false;
      return;
    }

    if (!enabled || !query || query.trim().length < minLength) {
      cancelInflight();
      setResults([]);
      return;
    }

    const requestId = ++requestIdRef.current;
    const timer = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      fetcher(query.trim(), controller.signal)
        .then((items) => {
          if (requestIdRef.current === requestId && !controller.signal.aborted) {
            setResults(items);
          }
        })
        .catch(() => {
          if (requestIdRef.current === requestId && !controller.signal.aborted) {
            setResults([]);
          }
        });
    }, delayMs);

    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [query, enabled, minLength, delayMs, fetcher, cancelInflight]);

  return { results, clear, suppressNext };
}
