import { useCallback, useRef, useState } from 'react';
import { AuthExpiredError, searchCourse } from '../lib/api';
import { track } from '../lib/telemetry';

export function hasAnyFilter(filters) {
  return Object.values(filters).some((value) =>
    Array.isArray(value) ? value.length > 0 : value != null && value !== false
  );
}

// Encapsulates course search lifecycle with AbortController cancellation and session auto-retry.
export function useCourseSearch(runWithSession) {
  const [sections, setSections] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | loading | error | authExpired
  const [errorMessage, setErrorMessage] = useState('');
  const abortRef = useRef(null);

  const search = useCallback(
    async ({ subjectCourse, term, filters }) => {
      const code = subjectCourse.trim().toUpperCase();
      if (!code && !hasAnyFilter(filters)) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setStatus('loading');
      setErrorMessage('');

      try {
        const result = await runWithSession((token) =>
          searchCourse(code || undefined, term, token, filters, { signal: controller.signal })
        );
        if (controller.signal.aborted) return;

        setSections(result.sections);
        setTotalCount(result.totalCount ?? result.sections.length);
        setStatus('idle');
        track(result.sections.length > 0 ? 'search_ok' : 'search_empty');
      } catch (err) {
        if (err?.name === 'AbortError') return;

        track('search_error');
        setErrorMessage(err.message);
        setStatus(err instanceof AuthExpiredError ? 'authExpired' : 'error');
        setSections(null);
        setTotalCount(0);
      }
    },
    [runWithSession]
  );

  return { sections, totalCount, status, errorMessage, search };
}
