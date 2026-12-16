import { AuthExpiredError, UpstreamTimeoutError } from './errors.js';
import { absorbResponseCookies, serializeCookies } from './cookieJar.js';

export const BANNER_ORIGIN = 'https://registration9.uc.cl';
export const BANNER_BASE = `${BANNER_ORIGIN}/StudentRegistrationSsb/ssb`;

export const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36';

export function buildBannerHeaders(session, extra = {}) {
  return {
    Accept: 'application/json, text/javascript, */*; q=0.01',
    'Accept-Language': 'en-US,en;q=0.9,es-CL;q=0.8,es;q=0.7',
    'Cache-Control': 'no-cache',
    Cookie: serializeCookies(session.cookies),
    Pragma: 'no-cache',
    Referer: `${BANNER_BASE}/classSearch/classSearch`,
    'User-Agent': DEFAULT_USER_AGENT,
    'X-Requested-With': 'XMLHttpRequest',
    'X-Synchronizer-Token': session.synchronizerToken ?? '',
    ...extra,
  };
}

// Banner loves returning HTTP 200 HTML error/login pages when a session dies instead of a 401,
// so content-type is the real lie detector here, bestie.
export function isJsonResponse(res) {
  const contentType = res.headers.get('content-type') ?? '';
  return contentType.includes('application/json') || contentType.includes('javascript');
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = 15_000) {
  try {
    return await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new UpstreamTimeoutError();
    }
    throw err;
  }
}

export async function bannerFetch(path, session, { method = 'GET', headers = {}, body, expectJson = true, timeoutMs = 15_000 } = {}) {
  const res = await fetchWithTimeout(
    `${BANNER_BASE}${path}`,
    {
      method,
      headers: buildBannerHeaders(session, headers),
      body,
    },
    timeoutMs
  );

  absorbResponseCookies(session, res);

  if (expectJson) {
    if (!isJsonResponse(res)) {
      // Drain body cleanly so Node's connection pool stays unbothered.
      await res.text().catch(() => {});
      throw new AuthExpiredError();
    }
    return res.json();
  }

  await res.text().catch(() => {});
  return res;
}
