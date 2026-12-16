import { DAY_KEYS_BY_BANNER_INDEX } from './days.js';

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8787';
const SESSION_EXPIRED_MSG = 'Tu sesión de búsqueda expiró, se creará una nueva.';
const RATE_LIMITED_MSG = 'Demasiadas solicitudes seguidas, espera un poquito y vuelve a intentar.';

const SCALAR_FILTER_KEYS = [
  'subject',
  'courseNumber',
  'instructor',
  'instructionalMethod',
  'college',
  'campus',
  'attribute',
  'partOfTerm',
];

export class AuthExpiredError extends Error {
  constructor(message = SESSION_EXPIRED_MSG) {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export async function createAnonymousSession({ signal } = {}) {
  const res = await fetch(`${API_BASE}/api/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
  });

  if (res.status === 429) {
    throw new Error(RATE_LIMITED_MSG);
  }
  if (!res.ok) {
    throw new Error(`Anonymous session failed (${res.status})`);
  }
  return res.json();
}

export async function recordVisit({ signal } = {}) {
  const res = await fetch(`${API_BASE}/api/visits`, {
    method: 'POST',
    signal,
  });

  if (!res.ok) {
    throw new Error(`Visit counter failed (${res.status})`);
  }
  return res.json();
}

function authedGet(path, token, signal) {
  return fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
}

async function parseJsonOrThrow(res) {
  if (res.status === 401) {
    throw new AuthExpiredError(SESSION_EXPIRED_MSG);
  }
  if (res.status === 429) {
    throw new Error(RATE_LIMITED_MSG);
  }
  if (!res.ok) {
    throw new Error(`Request failed (${res.status})`);
  }
  return res.json();
}

export function buildSearchQueryString(subjectCourse, term, filters = {}) {
  const params = new URLSearchParams({ term });
  if (subjectCourse) params.set('subjectCourse', subjectCourse);

  for (const key of SCALAR_FILTER_KEYS) {
    if (filters[key]) params.set(key, filters[key]);
  }
  if (filters.openOnly) params.set('openOnly', 'true');

  for (const dayIndex of filters.daysOfWeek ?? []) {
    const dayName = DAY_KEYS_BY_BANNER_INDEX[dayIndex];
    if (dayName) params.set(`day_${dayName}`, 'true');
  }

  if (filters.startTime) {
    params.set('startHour', filters.startTime.hour);
    params.set('startMin', filters.startTime.min);
    params.set('startAmpm', filters.startTime.ampm);
  }
  if (filters.endTime) {
    params.set('endHour', filters.endTime.hour);
    params.set('endMin', filters.endTime.min);
    params.set('endAmpm', filters.endTime.ampm);
  }

  return params.toString();
}

export async function searchCourse(subjectCourse, term, token, filters = {}, { signal } = {}) {
  const query = buildSearchQueryString(subjectCourse, term, filters);
  const res = await authedGet(`/api/search?${query}`, token, signal);
  return parseJsonOrThrow(res);
}

export async function getFilterOptions(term, token, { signal } = {}) {
  const res = await authedGet(`/api/filters?${new URLSearchParams({ term })}`, token, signal);
  return parseJsonOrThrow(res);
}

export async function searchInstructors(query, term, token, { signal } = {}) {
  const res = await authedGet(
    `/api/instructors?${new URLSearchParams({ term, q: query })}`,
    token,
    signal
  );
  return parseJsonOrThrow(res);
}

export async function searchSubjectCourseCombos(query, term, token, { signal } = {}) {
  const res = await authedGet(
    `/api/subject-course-combos?${new URLSearchParams({ term, q: query })}`,
    token,
    signal
  );
  return parseJsonOrThrow(res);
}
