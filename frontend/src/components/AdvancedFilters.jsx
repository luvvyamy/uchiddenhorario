import { useCallback, useEffect, useState } from 'react';
import { getFilterOptions, searchInstructors } from '../lib/api';
import { DAYS } from '../lib/days';
import { EMPTY_TIME } from '../lib/time';
import { hasAnyFilter } from '../hooks/useCourseSearch';
import { Typeahead } from './Typeahead';
import { TimeSelect } from './TimeSelect';

// Declarative config replacing 5 copy-pasted <select> blocks -- clean, tidy, iconic.
const SELECT_FILTERS = [
  { key: 'college', label: 'Escuela', emptyLabel: '-- Todas --' },
  { key: 'campus', label: 'Campus', emptyLabel: '-- Todos --' },
  { key: 'instructionalMethod', label: 'Formato Curso', emptyLabel: '-- Todos --' },
  { key: 'attribute', label: 'Área Formación General', emptyLabel: '-- Todas --' },
  { key: 'partOfTerm', label: 'Permite Retiro', emptyLabel: '-- Todos --' },
];

function FilterSelect({ id, label, emptyLabel, options, value, onChange }) {
  return (
    <div className="filter-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value ?? ''} onChange={(event) => onChange(event.target.value || undefined)}>
        <option value="">{emptyLabel}</option>
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.description}
          </option>
        ))}
      </select>
    </div>
  );
}

export function AdvancedFilters({ term, sessionReady, runWithSession, filters, onChange }) {
  const [open, setOpen] = useState(false);
  const [optionsByTerm, setOptionsByTerm] = useState({});
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [instructorQuery, setInstructorQuery] = useState('');
  const [selectedInstructorLabel, setSelectedInstructorLabel] = useState('');

  const options = optionsByTerm[term] ?? null;

  useEffect(() => {
    if (!open || !sessionReady || options) return;

    const controller = new AbortController();
    setLoadingOptions(true);

    runWithSession((token) => getFilterOptions(term, token, { signal: controller.signal }))
      .then((loaded) => {
        if (!controller.signal.aborted) {
          setOptionsByTerm((prev) => ({ ...prev, [term]: loaded }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoadingOptions(false);
      });

    return () => controller.abort();
  }, [open, sessionReady, term, options, runWithSession]);

  const fetchInstructors = useCallback(
    (query, signal) =>
      runWithSession((token) => searchInstructors(query, term, token, { signal })),
    [runWithSession, term]
  );

  function setFilter(key, value) {
    onChange({ ...filters, [key]: value });
  }

  function toggleDay(bannerIndex) {
    const current = filters.daysOfWeek ?? [];
    const next = current.includes(bannerIndex)
      ? current.filter((day) => day !== bannerIndex)
      : [...current, bannerIndex];
    setFilter('daysOfWeek', next.length > 0 ? next : undefined);
  }

  function pickInstructor(instructor) {
    setFilter('instructor', instructor.code);
    setSelectedInstructorLabel(instructor.description);
    setInstructorQuery('');
  }

  function clearInstructor() {
    setFilter('instructor', undefined);
    setSelectedInstructorLabel('');
  }

  function clearAllFilters() {
    onChange({});
    setInstructorQuery('');
    setSelectedInstructorLabel('');
  }

  const activeFilterExists = hasAnyFilter(filters);

  return (
    <div className="advanced-filters">
      <div className="advanced-filters__bar">
        <button type="button" className="link-button" onClick={() => setOpen((prev) => !prev)}>
          {open ? 'ocultar filtros avanzados ▲' : 'filtros avanzados ▼'}
        </button>
        {activeFilterExists && (
          <button type="button" className="link-button" onClick={clearAllFilters}>
            limpiar filtros
          </button>
        )}
      </div>

      {open && (
        <div className="advanced-filters__body">
          <div className="filter-field">
            <label>Profesor</label>
            {filters.instructor ? (
              <span className="filter-chip">
                {selectedInstructorLabel || filters.instructor}
                <button
                  type="button"
                  className="filter-chip__remove"
                  aria-label="Quitar filtro de profesor"
                  onClick={clearInstructor}
                >
                  ×
                </button>
              </span>
            ) : (
              <Typeahead
                value={instructorQuery}
                onChange={setInstructorQuery}
                onSelect={pickInstructor}
                fetcher={fetchInstructors}
                enabled={sessionReady}
                delayMs={300}
                placeholder="Escribe un nombre..."
                ariaLabel="Buscar profesor"
              />
            )}
          </div>

          {loadingOptions && !options && (
            <p className="advanced-filters__loading">Cargando opciones del semestre…</p>
          )}

          {options &&
            SELECT_FILTERS.map((cfg) => (
              <FilterSelect
                key={cfg.key}
                id={`filter-${cfg.key}`}
                label={cfg.label}
                emptyLabel={cfg.emptyLabel}
                options={options[cfg.key] ?? []}
                value={filters[cfg.key]}
                onChange={(val) => setFilter(cfg.key, val)}
              />
            ))}

          <div className="filter-field">
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={Boolean(filters.openOnly)}
                onChange={(event) => setFilter('openOnly', event.target.checked || undefined)}
              />
              <span>Solo cursos con vacantes disponibles</span>
            </label>
          </div>

          <div className="filter-field">
            <label>Días de Clases</label>
            <div className="day-checkboxes">
              {DAYS.map((day) => (
                <label key={day.bannerIndex} className="day-checkbox">
                  <input
                    type="checkbox"
                    checked={(filters.daysOfWeek ?? []).includes(day.bannerIndex)}
                    onChange={() => toggleDay(day.bannerIndex)}
                  />
                  {day.short}
                </label>
              ))}
            </div>
          </div>

          <div className="filter-field">
            <label>Hora Inicio</label>
            <TimeSelect
              labelPrefix="Hora inicio"
              value={filters.startTime ?? EMPTY_TIME}
              onChange={(val) => setFilter('startTime', val)}
            />
          </div>

          <div className="filter-field">
            <label>Hora Fin</label>
            <TimeSelect
              labelPrefix="Hora fin"
              value={filters.endTime ?? EMPTY_TIME}
              onChange={(val) => setFilter('endTime', val)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
