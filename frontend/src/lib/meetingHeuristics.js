// Best-effort heuristic for spotting one-off assessments (Interrogaciones, Examen)
// vs genuine weekly classes. Only pre-sets checkbox defaults in AddToHorarioPicker;
// the user always has final say over what lands on their weekly grid.
const MS_PER_DAY = 1000 * 60 * 60 * 24;
const ONE_OFF_MAX_SINGLE_EVENT_DAYS = 7;
const ONE_OFF_MIN_SPAN_DAYS = 120;

function parseUsDate(mmddyyyy) {
  if (typeof mmddyyyy !== 'string') return null;
  const [month, day, year] = mmddyyyy.split('/').map(Number);
  if (!month || !day || !year) return null;
  return new Date(year, month - 1, day);
}

export function looksLikeOneOff(block) {
  if (!block?.startDate || !block?.endDate) return false;
  const start = parseUsDate(block.startDate);
  const end = parseUsDate(block.endDate);
  if (!start || !end) return false;

  const spanDays = (end - start) / MS_PER_DAY;
  if (Number.isNaN(spanDays)) return false;

  return spanDays < ONE_OFF_MAX_SINGLE_EVENT_DAYS || spanDays >= ONE_OFF_MIN_SPAN_DAYS;
}
