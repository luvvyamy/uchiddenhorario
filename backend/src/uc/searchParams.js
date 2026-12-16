// Single source of truth on the backend for Express query parsing -> Banner searchResults params.
// Banner uses 0=Sunday..6=Saturday (per firstDayOfTheWeek), so keep this order sacred!
export const BANNER_DAY_KEYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const SIMPLE_FILTER_TO_BANNER_PARAM = [
  ['subject', 'txt_subject'],
  ['courseNumber', 'txt_courseNumber'],
  ['instructor', 'txt_instructor'],
  ['instructionalMethod', 'txt_instructionalMethod'],
  ['college', 'txt_college'],
  ['campus', 'txt_campus'],
  ['attribute', 'txt_attribute'],
  ['partOfTerm', 'txt_partOfTerm'],
];

function parseTimeParam(hour, min, ampm) {
  if (!hour || !min || !ampm) return null;
  return { hour: String(hour), min: String(min), ampm: String(ampm) };
}

function parseBoundedInt(raw, fallback, { min, max }) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const parsed = Number.parseInt(String(raw), 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function parseSearchRequestQuery(query) {
  const { subjectCourse, term, pageOffset, pageMaxSize, ...q } = query;

  const daysOfWeek = BANNER_DAY_KEYS.map((day, idx) => (q[`day_${day}`] === 'true' ? idx : null)).filter(
    (idx) => idx !== null
  );

  const filters = {
    subject: q.subject ? String(q.subject).toUpperCase() : undefined,
    courseNumber: q.courseNumber ? String(q.courseNumber) : undefined,
    instructor: q.instructor ? String(q.instructor) : undefined,
    instructionalMethod: q.instructionalMethod ? String(q.instructionalMethod) : undefined,
    college: q.college ? String(q.college) : undefined,
    campus: q.campus ? String(q.campus) : undefined,
    attribute: q.attribute ? String(q.attribute) : undefined,
    partOfTerm: q.partOfTerm ? String(q.partOfTerm) : undefined,
    openOnly: q.openOnly === 'true',
    daysOfWeek: daysOfWeek.length > 0 ? daysOfWeek : undefined,
    startTime: parseTimeParam(q.startHour, q.startMin, q.startAmpm),
    endTime: parseTimeParam(q.endHour, q.endMin, q.endAmpm),
  };

  return {
    subjectCourse: subjectCourse ? String(subjectCourse).toUpperCase() : undefined,
    term: term ? String(term) : '',
    pageOffset: parseBoundedInt(pageOffset, 0, { min: 0, max: 10_000 }),
    pageMaxSize: parseBoundedInt(pageMaxSize, 20, { min: 1, max: 50 }),
    filters,
  };
}

// Verified live against registration9.uc.cl: these are the filter params Banner
// actually honors server-side. Decorative-only fields (txt_courseTitle, txt_keyword*,
// txt_credithour*) are intentionally omitted so we never lie to the user.
export function buildBannerSearchParams({
  subjectCourse,
  term,
  pageOffset = 0,
  pageMaxSize = 20,
  uniqueSessionId,
  filters = {},
}) {
  const params = new URLSearchParams({
    txt_term: term,
    startDatepicker: '',
    endDatepicker: '',
    uniqueSessionId,
    pageOffset: String(pageOffset),
    pageMaxSize: String(pageMaxSize),
    sortColumn: 'subjectDescription',
    sortDirection: 'asc',
  });

  if (subjectCourse) params.set('txt_subjectcoursecombo', subjectCourse);

  for (const [filterKey, bannerParam] of SIMPLE_FILTER_TO_BANNER_PARAM) {
    if (filters[filterKey]) {
      params.set(bannerParam, filters[filterKey]);
    }
  }

  if (filters.openOnly) params.set('chk_open_only', 'true');

  for (const dow of filters.daysOfWeek ?? []) {
    params.set(`chk_include_${dow}`, 'true');
  }

  if (filters.startTime) {
    const { hour, min, ampm } = filters.startTime;
    params.set('select_start_hour', hour);
    params.set('select_start_min', min);
    params.set('select_start_ampm', ampm);
  }

  if (filters.endTime) {
    const { hour, min, ampm } = filters.endTime;
    params.set('select_end_hour', hour);
    params.set('select_end_min', min);
    params.set('select_end_ampm', ampm);
  }

  return params;
}
