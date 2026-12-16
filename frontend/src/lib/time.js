// Null-safe time helpers shared by horarioStore, HorarioGrid, TimeSelect, and SectionCard.
export const EMPTY_TIME = { hour: '', min: '', ampm: '' };

export function timeToMinutes(hhmm) {
  if (typeof hhmm !== 'string' || !hhmm.includes(':')) return null;
  const [hours, minutes] = hhmm.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

export function formatHourMark(totalMinutes) {
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:00`;
}

export function formatTimeRange(beginTime, endTime) {
  if (!beginTime || !endTime) return null;
  return `${beginTime}–${endTime}`;
}
