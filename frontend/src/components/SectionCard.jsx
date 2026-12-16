import { useState } from 'react';
import { shortDays } from '../lib/days';
import { formatTimeRange } from '../lib/time';
import { AddToHorarioPicker } from './AddToHorarioPicker';

function SeatBadge({ seatsAvailable, maximumEnrollment }) {
  const isFull = seatsAvailable <= 0;
  return (
    <span className={`seat-badge ${isFull ? 'seat-badge--full' : 'seat-badge--open'}`}>
      {isFull ? '✖ ' : '★ '}
      {seatsAvailable}/{maximumEnrollment} cupos
    </span>
  );
}

function MeetingRow({ meeting }) {
  const timeRange = formatTimeRange(meeting.beginTime, meeting.endTime);
  const place = [meeting.building, meeting.room].filter(Boolean).join(' · ');

  return (
    <li className="meeting-row">
      <span className="meeting-type">{meeting.typeDescription}</span>
      {meeting.days.length > 0 && <span>{shortDays(meeting.days)}</span>}
      {timeRange && <span>{timeRange}</span>}
      {place && <span className="meeting-place">{place}</span>}
    </li>
  );
}

export function SectionCard({ section, isAdded, onAddToHorario }) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <article className="section-card">
      <header className="section-card__header">
        <div>
          <h3>
            ✦ {section.subjectCourse} &middot; Sección {section.section}
          </h3>
          <p className="section-card__title">{section.title}</p>
        </div>
        <div className="section-card__header-actions">
          <SeatBadge seatsAvailable={section.seatsAvailable} maximumEnrollment={section.maximumEnrollment} />
          <button
            type="button"
            className={`add-to-horario-btn ${isAdded ? 'add-to-horario-btn--added' : ''}`}
            onClick={() => setPickerOpen(true)}
            disabled={isAdded}
          >
            {isAdded ? '✓ EN TU HORARIO' : '★ + AGREGAR A MI HORARIO'}
          </button>
        </div>
      </header>

      <img
        src="/gifs/90s-divider-rainbow-thin.gif"
        alt=""
        className="section-card__divider"
      />

      <dl className="section-card__meta">
        <div>
          <dt>NRC</dt>
          <dd>{section.nrc}</dd>
        </div>
        <div>
          <dt>Créditos</dt>
          <dd>{section.credits}</dd>
        </div>
        <div>
          <dt>Campus</dt>
          <dd>{section.campus}</dd>
        </div>
        <div>
          <dt>Formato</dt>
          <dd>{section.instructionalMethod}</dd>
        </div>
      </dl>

      {section.instructors.length > 0 && (
        <p className="section-card__instructors">
          ★ Prof: {section.instructors.map((instructor) => instructor.name).join(', ')}
        </p>
      )}

      {section.meetings.length > 0 && (
        <ul className="meeting-list">
          {section.meetings.map((meeting, idx) => (
            <MeetingRow key={idx} meeting={meeting} />
          ))}
        </ul>
      )}

      {pickerOpen && (
        <AddToHorarioPicker
          section={section}
          onClose={() => setPickerOpen(false)}
          onConfirm={onAddToHorario}
        />
      )}
    </article>
  );
}
