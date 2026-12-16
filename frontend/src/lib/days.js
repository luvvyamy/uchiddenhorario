// ONE single source of truth for days of the week across the entire frontend, periodt!
// Ordered 0=Sunday..6=Saturday to match Banner's firstDayOfTheWeek indexing.
export const DAYS = [
  { key: 'sunday', short: 'Dom', bannerIndex: 0, inGrid: false },
  { key: 'monday', short: 'Lun', bannerIndex: 1, inGrid: true },
  { key: 'tuesday', short: 'Mar', bannerIndex: 2, inGrid: true },
  { key: 'wednesday', short: 'Mié', bannerIndex: 3, inGrid: true },
  { key: 'thursday', short: 'Jue', bannerIndex: 4, inGrid: true },
  { key: 'friday', short: 'Vie', bannerIndex: 5, inGrid: true },
  { key: 'saturday', short: 'Sáb', bannerIndex: 6, inGrid: true },
];

export const DAY_KEYS_BY_BANNER_INDEX = DAYS.map((day) => day.key);
export const ALL_DAY_KEYS = DAYS.map((day) => day.key);
export const GRID_DAY_COLUMNS = DAYS.filter((day) => day.inGrid);

const SHORT_BY_KEY = Object.fromEntries(DAYS.map((day) => [day.key, day.short]));

export function shortDays(dayKeys) {
  return dayKeys.map((dayKey) => SHORT_BY_KEY[dayKey] ?? dayKey).join(' / ');
}
