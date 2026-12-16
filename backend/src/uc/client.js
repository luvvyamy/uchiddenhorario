import crypto from 'node:crypto';
import { AuthExpiredError } from './errors.js';
import { CookieJar } from './cookieJar.js';
import { BANNER_BASE, BANNER_ORIGIN, DEFAULT_USER_AGENT, bannerFetch, fetchWithTimeout } from './http.js';
import { normalizeLookupItem, normalizeSection } from './normalizers.js';
import { buildBannerSearchParams } from './searchParams.js';
import { createLookupCache } from './lookupCache.js';

const CACHEABLE_LOOKUPS = {
  attribute: 'get_attribute',
  partOfTerm: 'get_partOfTerm',
  campus: 'get_campus',
  instructionalMethod: 'get_instructionalMethod',
  college: 'get_college',
  subject: 'get_subject',
};

function generateUniqueSessionId() {
  // Fresh Banner uniqueSessionId per anonymous session instead of everyone sharing one global ID.
  return `nwsef${Date.now()}${crypto.randomBytes(2).toString('hex')}`;
}

export function createUcClient({ timeoutMs = 15_000, lookupCacheTtlMs = 6 * 60 * 60 * 1000 } = {}) {
  const lookupCache = createLookupCache({ ttlMs: lookupCacheTtlMs });

  async function createAnonymousUcSession() {
    const jar = new CookieJar();

    const termSelectionRes = await fetchWithTimeout(
      `${BANNER_BASE}/term/termSelection?mode=search`,
      {
        redirect: 'follow',
        headers: { 'User-Agent': DEFAULT_USER_AGENT },
      },
      timeoutMs
    );
    jar.absorb(termSelectionRes);
    await termSelectionRes.text();

    const classSearchRes = await fetchWithTimeout(
      `${BANNER_BASE}/classSearch/classSearch`,
      {
        redirect: 'follow',
        headers: {
          Cookie: jar.toCookieHeader(),
          'User-Agent': DEFAULT_USER_AGENT,
        },
      },
      timeoutMs
    );
    jar.absorb(classSearchRes);
    await classSearchRes.text();

    const jsessionId = jar.get('JSESSIONID');
    if (!jsessionId) {
      throw new AuthExpiredError('Banner did not return a JSESSIONID for the anonymous session');
    }

    return {
      cookies: jar.toObject(),
      jsessionId,
      synchronizerToken: null,
      uniqueSessionId: generateUniqueSessionId(),
      anonymous: true,
    };
  }

  // Banner caches search-form state server-side per JSESSIONID -- filters from an earlier
  // query silently haunt later searches unless resetDataForm runs first.
  async function resetSearchForm(session) {
    await bannerFetch('/classSearch/resetDataForm', session, {
      expectJson: false,
      timeoutMs,
    });
  }

  // Banner also pins the active term server-side; re-selecting before every search prevents
  // mysterious empty result sets on first search or after a term switch.
  async function selectTerm(term, session) {
    return bannerFetch('/term/search?mode=search', session, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Origin: BANNER_ORIGIN,
        Referer: `${BANNER_BASE}/term/termSelection?mode=search`,
      },
      body: new URLSearchParams({
        term,
        studyPath: '',
        studyPathText: '',
        startDatepicker: '',
        endDatepicker: '',
        uniqueSessionId: session.uniqueSessionId,
      }).toString(),
      timeoutMs,
    });
  }

  // One unified lookup fetcher instead of three copy-pasted twins, periodt.
  async function fetchBannerLookup({ endpoint, term, session, searchTerm = '', max = 1000 }) {
    if (!session) throw new AuthExpiredError();

    const params = new URLSearchParams({
      searchTerm,
      term,
      offset: '1',
      max: String(max),
      uniqueSessionId: session.uniqueSessionId,
    });

    const json = await bannerFetch(`/classSearch/${endpoint}?${params.toString()}`, session, { timeoutMs });
    return (Array.isArray(json) ? json : []).map(normalizeLookupItem);
  }

  async function searchCourse({
    subjectCourse,
    term,
    pageOffset = 0,
    pageMaxSize = 20,
    session,
    filters = {},
  }) {
    if (!session) throw new AuthExpiredError();

    await resetSearchForm(session);
    await selectTerm(term, session);

    const params = buildBannerSearchParams({
      subjectCourse,
      term,
      pageOffset,
      pageMaxSize,
      uniqueSessionId: session.uniqueSessionId,
      filters,
    });

    const json = await bannerFetch(`/searchResults/searchResults?${params.toString()}`, session, {
      timeoutMs,
    });
    const sections = (json.data ?? []).map(normalizeSection);

    return {
      success: json.success ?? false,
      totalCount: json.totalCount ?? sections.length,
      sections,
    };
  }

  async function getFilterOptions(term, session) {
    if (!session) throw new AuthExpiredError();

    const cached = lookupCache.get(term);
    if (cached) return cached;

    const entries = await Promise.all(
      Object.entries(CACHEABLE_LOOKUPS).map(async ([key, endpoint]) => [
        key,
        await fetchBannerLookup({ endpoint, term, session, searchTerm: '', max: 1000 }),
      ])
    );

    const options = Object.fromEntries(entries);
    lookupCache.set(term, options);
    return options;
  }

  async function searchInstructors(query, term, session) {
    return fetchBannerLookup({
      endpoint: 'get_instructor',
      term,
      session,
      searchTerm: query,
      max: 10,
    });
  }

  async function searchSubjectCourseCombos(query, term, session) {
    return fetchBannerLookup({
      endpoint: 'get_subjectcoursecombo',
      term,
      session,
      searchTerm: query,
      max: 15,
    });
  }

  return {
    createAnonymousUcSession,
    searchCourse,
    getFilterOptions,
    searchInstructors,
    searchSubjectCourseCombos,
  };
}
