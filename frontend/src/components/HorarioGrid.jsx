import { useMemo, useState } from 'react';
import { GRID_DAY_COLUMNS } from '../lib/days';
import { formatHourMark } from '../lib/time';
import { blockKey, findConflicts } from '../lib/horarioStore';
import { layoutDayBlocks } from '../lib/horarioLayout';

// Continuous timeline from 08:00 to 21:30 so odd-length blocks still render proportionally.
const DAY_START_MIN = 8 * 60;
const DAY_END_MIN = 21 * 60 + 30;
const PX_PER_MIN = 1.4;
const GRID_HEIGHT_PX = (DAY_END_MIN - DAY_START_MIN) * PX_PER_MIN;

const HOUR_MARKS = Array.from(
  { length: Math.ceil((DAY_END_MIN - DAY_START_MIN) / 60) + 1 },
  (_, idx) => DAY_START_MIN + idx * 60
).filter((minute) => minute <= DAY_END_MIN);

function GridBlock({ entry, block, start, end, isConflicted, isSelected, onSelect, column, columnCount }) {
  const top = (start - DAY_START_MIN) * PX_PER_MIN;
  const height = (end - start) * PX_PER_MIN;
  const widthPct = 100 / columnCount;

  return (
    <button
      type="button"
      className={`horario-block ${isConflicted ? 'horario-block--conflict' : ''} ${
        isSelected ? 'horario-block--selected' : ''
      }`}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        left: `${column * widthPct}%`,
        width: `${widthPct}%`,
        backgroundColor: entry.color,
      }}
      onClick={() => onSelect(entry.nrc)}
      title={`${entry.subjectCourse} · ${block.typeDescription}`}
    >
      <span className="horario-block__course">{entry.subjectCourse}</span>
      <span className="horario-block__type">{block.typeDescription}</span>
    </button>
  );
}

export function HorarioGrid({ entries, onRemove, onColorChange }) {
  const [selectedNrc, setSelectedNrc] = useState(null);
  const conflicts = useMemo(() => findConflicts(entries), [entries]);

  const placedByDay = useMemo(() => {
    const rawByDay = Object.fromEntries(GRID_DAY_COLUMNS.map((day) => [day.key, []]));
    for (const entry of entries) {
      for (const block of entry.weeklySchedule) {
        for (const dayKey of block.days) {
          if (rawByDay[dayKey]) rawByDay[dayKey].push({ entry, block });
        }
      }
    }
    return Object.fromEntries(
      GRID_DAY_COLUMNS.map((day) => [day.key, layoutDayBlocks(rawByDay[day.key])])
    );
  }, [entries]);

  function handleRemove(nrc) {
    onRemove(nrc);
    if (selectedNrc === nrc) setSelectedNrc(null);
  }

  if (entries.length === 0) {
    return (
      <div className="horario-empty">
        <img
          src="/gifs/konosuba-kazuma-dance.gif"
          alt="Kazuma dancing while horario is empty"
          className="horario-empty__gif"
        />
        <p>★ Todavía no has agregado ningún curso a tu horario ✨ ¡Busca un ramo y hazlo explotar! ★</p>
      </div>
    );
  }

  return (
    <div className="horario">
      {conflicts.size > 0 && (
        <div className="horario-conflict-alert" role="status">
          <img src="/gifs/konosuba-darkness-happy.gif" alt="Darkness enjoying schedule conflicts" />
          <div>
            <strong>⚠ CHOQUE DE HORARIO DETECTADO!! ⚠</strong>
            <br />
            Tienes bloques superpuestos (marcados con rayas rojas). Darkness está sospechosamente feliz con esto...
          </div>
        </div>
      )}

      <p className="horario-scroll-hint" aria-hidden="true">
        ◄ DESLIZA EL HORARIO PARA VER LUN–SÁB ►
      </p>

      <div className="horario-grid">
        <div className="horario-grid__corner">HRS</div>
        {GRID_DAY_COLUMNS.map((day) => (
          <div key={day.key} className="horario-grid__day-label">
            {day.short}
          </div>
        ))}

        <div className="horario-grid__timeline" style={{ height: `${GRID_HEIGHT_PX}px` }}>
          {HOUR_MARKS.map((minute) => (
            <span
              key={minute}
              className="horario-grid__hour-mark"
              style={{ top: `${(minute - DAY_START_MIN) * PX_PER_MIN}px` }}
            >
              {formatHourMark(minute)}
            </span>
          ))}
        </div>

        {GRID_DAY_COLUMNS.map((day) => (
          <div
            key={day.key}
            className="horario-grid__column"
            style={{
              height: `${GRID_HEIGHT_PX}px`,
              backgroundImage: `repeating-linear-gradient(to bottom, rgba(168, 85, 255, 0.35) 0, rgba(168, 85, 255, 0.35) 1px, transparent 1px, transparent ${
                60 * PX_PER_MIN
              }px)`,
            }}
          >
            {placedByDay[day.key].map(({ entry, block, start, end, column, columnCount }) => {
              const key = blockKey(entry.nrc, block, day.key);
              return (
                <GridBlock
                  key={key}
                  entry={entry}
                  block={block}
                  start={start}
                  end={end}
                  column={column}
                  columnCount={columnCount}
                  isConflicted={conflicts.has(key)}
                  isSelected={selectedNrc === entry.nrc}
                  onSelect={setSelectedNrc}
                />
              );
            })}
          </div>
        ))}
      </div>

      <ul className="horario-legend">
        {entries.map((entry) => (
          <li key={entry.nrc} className="horario-legend__item">
            <input
              type="color"
              value={entry.color}
              onChange={(event) => onColorChange(entry.nrc, event.target.value)}
              className="horario-legend__color"
              aria-label={`Color de ${entry.subjectCourse}`}
              title="Cambiar color"
            />
            <span className="horario-legend__label">
              {entry.subjectCourse} · Sec {entry.section}
            </span>
            <button
              type="button"
              className="link-button horario-legend__remove"
              onClick={() => handleRemove(entry.nrc)}
            >
              ✖ quitar
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
