import { useState } from 'react';
import { DEFAULT_TERM } from './lib/terms';
import { useSession } from './hooks/useSession';
import { useHorario } from './hooks/useHorario';
import { useCourseSearch } from './hooks/useCourseSearch';
import { SearchForm } from './components/SearchForm';
import { AdvancedFilters } from './components/AdvancedFilters';
import { SectionCard } from './components/SectionCard';
import { HorarioGrid } from './components/HorarioGrid';

function App() {
  const [subjectCourse, setSubjectCourse] = useState('');
  const [term, setTerm] = useState(DEFAULT_TERM);
  const [filters, setFilters] = useState({});

  const session = useSession();
  const horario = useHorario();
  const courseSearch = useCourseSearch(session.runWithSession);

  const sessionReady = Boolean(session.token);

  function handleSubmit(event) {
    event.preventDefault();
    if (!sessionReady) return;
    courseSearch.search({ subjectCourse, term, filters });
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1>uchiddenhorario</h1>
        <p>Buscador rápido de secciones y horarios UC</p>
      </header>

      {session.status === 'error' && (
        <p className="banner banner--danger">
          {session.error} Recarga la página para intentarlo de nuevo.
        </p>
      )}

      {sessionReady && (
        <>
          <SearchForm
            subjectCourse={subjectCourse}
            onSubjectCourseChange={setSubjectCourse}
            term={term}
            onTermChange={setTerm}
            isLoading={courseSearch.status === 'loading'}
            runWithSession={session.runWithSession}
            sessionReady={sessionReady}
            onSubmit={handleSubmit}
          />
          <AdvancedFilters
            term={term}
            sessionReady={sessionReady}
            runWithSession={session.runWithSession}
            filters={filters}
            onChange={setFilters}
          />
        </>
      )}

      {courseSearch.status === 'authExpired' && (
        <p className="banner banner--warn">
          {courseSearch.errorMessage || 'Tu sesión anónima expiró, se creó una nueva.'}
        </p>
      )}

      {courseSearch.status === 'error' && (
        <p className="banner banner--danger">
          {courseSearch.errorMessage || 'Algo falló buscando el ramo.'}
        </p>
      )}

      {courseSearch.sections !== null && courseSearch.status === 'idle' && (
        <main className="results">
          {courseSearch.sections.length === 0 ? (
            <p className="empty-state">No se encontraron secciones con estos criterios.</p>
          ) : (
            <>
              <p className="results__summary">
                Mostrando {courseSearch.sections.length} de {courseSearch.totalCount}{' '}
                {courseSearch.totalCount === 1 ? 'sección' : 'secciones'}
              </p>
              {courseSearch.sections.map((section) => (
                <SectionCard
                  key={section.nrc}
                  section={section}
                  isAdded={horario.addedNrcs.has(section.nrc)}
                  onAddToHorario={horario.addSection}
                />
              ))}
            </>
          )}
        </main>
      )}

      <section className="horario-section">
        <h2>Mi Horario 💖</h2>
        <HorarioGrid
          entries={horario.entries}
          onRemove={horario.removeSection}
          onColorChange={horario.changeColor}
        />
      </section>
    </div>
  );
}

export default App;
