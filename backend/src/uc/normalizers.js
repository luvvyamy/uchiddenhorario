// Pure data-shaping queens -- zero network calls, 100% unit-testable, serving clean JSON.

const NAMED_HTML_ENTITIES = {
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  uuml: 'ü',
  ntilde: 'ñ',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Uuml: 'Ü',
  Ntilde: 'Ñ',
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  nbsp: ' ',
};

const ENTITY_PATTERN = /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g;

export function decodeHtmlEntities(str) {
  if (typeof str !== 'string') return str;
  return str.replace(ENTITY_PATTERN, (match, token) => {
    if (token.startsWith('#x') || token.startsWith('#X')) {
      const codePoint = Number.parseInt(token.slice(2), 16);
      return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
    }
    if (token.startsWith('#')) {
      const codePoint = Number.parseInt(token.slice(1), 10);
      return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
    }
    return NAMED_HTML_ENTITIES[token] ?? match;
  });
}

export function cleanFacultyName(displayName) {
  if (!displayName) return null;
  // Banner serves names as "Lastname1|Lastname2, Firstname" -> flip to "Firstname Lastname1 Lastname2".
  const [lastNames, firstNames] = displayName.split(',').map((part) => part.trim());
  if (!firstNames) return decodeHtmlEntities(lastNames ?? displayName);
  return decodeHtmlEntities(`${firstNames} ${lastNames.replace(/\|/g, ' ')}`);
}

export const SECTION_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export function formatTime(hhmm) {
  if (!hhmm || hhmm.length !== 4) return null;
  return `${hhmm.slice(0, 2)}:${hhmm.slice(2)}`;
}

// Banner does not expose a fixed list of "exam" meeting types (courses go up to INT3/INT4+),
// so the backend returns every meeting block raw and lets the frontend picker decide.
export function normalizeSection(raw) {
  const meetings = (raw.meetingsFaculty ?? [])
    .map((item) => item.meetingTime)
    .filter(Boolean)
    .map((mt) => ({
      type: mt.meetingType,
      typeDescription: decodeHtmlEntities(mt.meetingTypeDescription),
      beginTime: formatTime(mt.beginTime),
      endTime: formatTime(mt.endTime),
      days: SECTION_DAYS.filter((day) => Boolean(mt[day])),
      building: mt.buildingDescription ? decodeHtmlEntities(mt.buildingDescription) : null,
      room: mt.room && mt.room !== 'SIN SALA' ? mt.room : null,
      startDate: mt.startDate,
      endDate: mt.endDate,
    }));

  return {
    nrc: raw.courseReferenceNumber,
    subjectCourse: raw.subjectCourse,
    title: decodeHtmlEntities(raw.courseTitle),
    section: raw.sequenceNumber,
    credits: raw.creditHours,
    campus: decodeHtmlEntities(raw.campusDescription),
    instructionalMethod: decodeHtmlEntities(raw.instructionalMethodDescription),
    seatsAvailable: raw.seatsAvailable,
    maximumEnrollment: raw.maximumEnrollment,
    enrollment: raw.enrollment,
    waitAvailable: raw.waitAvailable,
    waitCapacity: raw.waitCapacity,
    isOpen: raw.openSection,
    instructors: (raw.faculty ?? []).map((faculty) => ({
      name: cleanFacultyName(faculty.displayName),
      email: faculty.emailAddress,
    })),
    meetings,
  };
}

export function normalizeLookupItem(item) {
  return {
    code: item.code,
    description: decodeHtmlEntities(item.description),
  };
}
