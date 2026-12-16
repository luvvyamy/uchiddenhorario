import { ALL_DAY_KEYS } from './days.js';
import { timeToMinutes } from './time.js';

const STORAGE_KEY = 'uchiddenhorario:mihorario';

// Cute pastel starter palette assigned round-robin as courses join the horario.
export const PALETTE = [
  '#ffb3d9', // pink
  '#b3e0ff', // sky
  '#c9b3ff', // lavender
  '#b3ffd9', // mint
  '#ffe0b3', // peach
  '#ffb3b3', // coral
  '#d9ffb3', // lime
  '#b3f0ff', // cyan
];

function getStorage() {
  return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
}

export function loadHorario() {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHorario(entries) {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function pickNextColor(existingEntries) {
  return PALETTE[existingEntries.length % PALETTE.length];
}

export function addHorarioEntry(entries, section) {
  if (entries.some((entry) => entry.nrc === section.nrc)) return entries;

  const newEntry = {
    nrc: section.nrc,
    subjectCourse: section.subjectCourse,
    title: section.title,
    section: section.section,
    color: pickNextColor(entries),
    weeklySchedule: section.weeklySchedule,
  };
  return [...entries, newEntry];
}

export function removeHorarioEntry(entries, nrc) {
  return entries.filter((entry) => entry.nrc !== nrc);
}

export function setHorarioColor(entries, nrc, color) {
  return entries.map((entry) => (entry.nrc === nrc ? { ...entry, color } : entry));
}

export function blockKey(nrc, block, day) {
  return `${nrc}:${block.type}:${day}:${block.beginTime}:${block.endTime ?? ''}`;
}

function blocksOverlapOnDay(blockA, blockB, day) {
  if (!blockA.days.includes(day) || !blockB.days.includes(day)) return false;

  const aStart = timeToMinutes(blockA.beginTime);
  const aEnd = timeToMinutes(blockA.endTime);
  const bStart = timeToMinutes(blockB.beginTime);
  const bEnd = timeToMinutes(blockB.endTime);

  if (aStart === null || aEnd === null || bStart === null || bEnd === null) return false;
  return aStart < bEnd && bStart < aEnd;
}

// Flags conflicts per rendered day-cell so a Monday clash never falsely stripes Wednesday.
export function findConflicts(entries) {
  const conflicts = new Set();

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      if (entries[i].nrc === entries[j].nrc) continue;
      for (const blockA of entries[i].weeklySchedule) {
        for (const blockB of entries[j].weeklySchedule) {
          for (const day of ALL_DAY_KEYS) {
            if (blocksOverlapOnDay(blockA, blockB, day)) {
              conflicts.add(blockKey(entries[i].nrc, blockA, day));
              conflicts.add(blockKey(entries[j].nrc, blockB, day));
            }
          }
        }
      }
    }
  }

  return conflicts;
}
