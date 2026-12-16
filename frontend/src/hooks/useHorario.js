import { useCallback, useMemo, useState } from 'react';
import {
  addHorarioEntry,
  loadHorario,
  removeHorarioEntry,
  saveHorario,
  setHorarioColor,
} from '../lib/horarioStore';

// Single reactive owner of Mi Horario state so SectionCard never parses localStorage per render.
export function useHorario() {
  const [entries, setEntries] = useState(() => loadHorario());

  const addedNrcs = useMemo(() => new Set(entries.map((entry) => entry.nrc)), [entries]);

  const addSection = useCallback((sectionWithSchedule) => {
    setEntries((prev) => {
      const next = addHorarioEntry(prev, sectionWithSchedule);
      saveHorario(next);
      return next;
    });
  }, []);

  const removeSection = useCallback((nrc) => {
    setEntries((prev) => {
      const next = removeHorarioEntry(prev, nrc);
      saveHorario(next);
      return next;
    });
  }, []);

  const changeColor = useCallback((nrc, color) => {
    setEntries((prev) => {
      const next = setHorarioColor(prev, nrc, color);
      saveHorario(next);
      return next;
    });
  }, []);

  return { entries, addedNrcs, addSection, removeSection, changeColor };
}
