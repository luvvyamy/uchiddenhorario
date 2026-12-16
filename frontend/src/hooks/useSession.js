import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthExpiredError, createAnonymousSession } from '../lib/api';

// Manages the in-memory anonymous Banner session token and transparently retries once
// whenever Banner expires a session mid-browsing.
export function useSession() {
  const [token, setToken] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');

  const tokenRef = useRef(null);
  const inflightRefreshRef = useRef(null);

  const refreshSession = useCallback(async () => {
    if (inflightRefreshRef.current) {
      return inflightRefreshRef.current;
    }

    setStatus('loading');
    setError('');

    const promise = createAnonymousSession()
      .then(({ token: freshToken }) => {
        tokenRef.current = freshToken;
        setToken(freshToken);
        setStatus('ready');
        return freshToken;
      })
      .catch(() => {
        tokenRef.current = null;
        setToken(null);
        setStatus('error');
        setError('No se pudo crear una sesión anónima con Banner.');
        return null;
      })
      .finally(() => {
        inflightRefreshRef.current = null;
      });

    inflightRefreshRef.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const runWithSession = useCallback(
    async (task) => {
      const currentToken = tokenRef.current;
      if (!currentToken) throw new AuthExpiredError();

      try {
        return await task(currentToken);
      } catch (err) {
        if (!(err instanceof AuthExpiredError)) throw err;
        const freshToken = await refreshSession();
        if (!freshToken) throw err;
        return task(freshToken);
      }
    },
    [refreshSession]
  );

  return { token, status, error, refreshSession, runWithSession };
}
