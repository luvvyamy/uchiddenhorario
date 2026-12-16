import { useEffect, useState } from 'react';
import { shortDays } from '../lib/days';
import { formatTimeRange } from '../lib/time';
import { looksLikeOneOff } from '../lib/meetingHeuristics';

export function AddToHorarioPicker({ section, onClose, onConfirm }) {
  const [checked, setChecked] = useState(() =>
    Object.fromEntries(section.meetings.map((meeting, idx) => [idx, !looksLikeOneOff(meeting)]))
  );

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function toggle(index) {
    setChecked((prev) => ({ ...prev, [index]: !prev[index] }));
  }

  function handleConfirm() {
    const weeklySchedule = section.meetings.filter((_, idx) => checked[idx]);
    onConfirm({ ...section, weeklySchedule });
    onClose();
  }

  return (
    <div className="picker-overlay" onClick={onClose}>
      <div
        className="picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="picker-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="win98-window__titlebar">
          <span className="win98-window__title">★ AGREGAR_RAMO.EXE -- {section.subjectCourse}</span>
          <span className="win98-window__controls" aria-hidden="true">
            <span className="win98-window__ctrl-btn">×</span>
          </span>
        </div>

        <div className="picker__body">
          <h3 id="picker-title">
            ¿Qué horarios agregar de {section.subjectCourse} · Sec {section.section}?
          </h3>
          <p className="picker__hint">
            Destildamos lo que parecen ser interrogaciones/exámenes (fechas puntuales), pero revisa tú misma, no somos infalibles ✨
          </p>
          <ul className="picker__list">
            {section.meetings.map((meeting, idx) => {
              const timeRange = formatTimeRange(meeting.beginTime, meeting.endTime);
              return (
                <li key={idx} className="picker__item">
                  <label>
                    <input type="checkbox" checked={Boolean(checked[idx])} onChange={() => toggle(idx)} />
                    <span className="picker__item-type">{meeting.typeDescription}</span>
                    {meeting.days.length > 0 && <span>{shortDays(meeting.days)}</span>}
                    {timeRange && <span>{timeRange}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="picker__actions">
            <button type="button" className="link-button" onClick={onClose}>
              ✖ cancelar
            </button>
            <button type="button" className="add-to-horario-btn" onClick={handleConfirm}>
              ★ agregar a mi horario
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
