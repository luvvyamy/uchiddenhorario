import { TERMS } from '../lib/terms';
import { SubjectCourseTypeahead } from './SubjectCourseTypeahead';

export function SearchForm({
  subjectCourse,
  onSubjectCourseChange,
  term,
  onTermChange,
  isLoading,
  runWithSession,
  sessionReady,
  onSubmit,
}) {
  return (
    <form className="search-form" onSubmit={onSubmit}>
      <SubjectCourseTypeahead
        value={subjectCourse}
        onChange={onSubjectCourseChange}
        term={term}
        runWithSession={runWithSession}
        enabled={sessionReady}
      />
      <select
        aria-label="Período académico"
        value={term}
        onChange={(event) => onTermChange(event.target.value)}
      >
        {TERMS.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Buscando…' : 'Buscar'}
      </button>
    </form>
  );
}
