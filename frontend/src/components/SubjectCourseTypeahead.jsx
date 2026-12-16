import { useCallback } from 'react';
import { searchSubjectCourseCombos } from '../lib/api';
import { Typeahead } from './Typeahead';

// Banner's searchResults only exact-matches complete siglas (e.g. IIC2133),
// so this autocomplete prefix-matches live via get_subjectcoursecombo.
export function SubjectCourseTypeahead({ value, onChange, term, runWithSession, enabled }) {
  const fetchCombos = useCallback(
    (query, signal) =>
      runWithSession((token) => searchSubjectCourseCombos(query, term, token, { signal })),
    [runWithSession, term]
  );

  return (
    <Typeahead
      value={value}
      onChange={onChange}
      onSelect={(combo) => onChange(combo.code)}
      fetcher={fetchCombos}
      enabled={enabled}
      delayMs={250}
      placeholder="Ej: IIC2133"
      ariaLabel="Sigla del curso"
      getLabel={(combo) => combo.code}
      autoFocus
    />
  );
}
