import { useEffect, useState } from 'react';
import { DEFAULT_TERM } from './lib/terms';
import { useSession } from './hooks/useSession';
import { useHorario } from './hooks/useHorario';
import { useCourseSearch } from './hooks/useCourseSearch';
import { useVisitCounter } from './hooks/useVisitCounter';
import { SearchForm } from './components/SearchForm';
import { AdvancedFilters } from './components/AdvancedFilters';
import { SectionCard } from './components/SectionCard';
import { HorarioGrid } from './components/HorarioGrid';
import { NeocitiesSidebar } from './components/NeocitiesSidebar';
import { SparkleTrail } from './components/SparkleTrail';
import { PrivacyNotice } from './components/PrivacyNotice';
import { track, trackOnce } from './lib/telemetry';

const FONT_MODES = [
  { id: 'dotgothic', label: 'DotGothic98' },
  { id: 'comicsans', label: 'Comic Sans' },
  { id: 'times96', label: 'Times 96' },
];

const BG_MODES = [
  { id: 'neon', label: 'Neon Stars' },
  { id: 'purple', label: 'Galaxy' },
  { id: 'classic', label: 'Space 97' },
];

const FOOTER_GIFS = [
  { src: '/gifs/konosuba-megumin-blush.gif', label: 'MEGUMIN ★' },
  { src: '/gifs/konosuba-aqua-smug.gif', label: 'AQUA SMUG' },
  { src: '/gifs/konosuba-kazuma-dance.gif', label: 'KAZUMA OP' },
  { src: '/gifs/konosuba-darkness-shy.gif', label: 'DARKNESS ♥' },
  { src: '/gifs/konosuba-explosion-stars.gif', label: 'EXPLOSION!!' },
];

function App() {
  const [subjectCourse, setSubjectCourse] = useState('');
  const [term, setTerm] = useState(DEFAULT_TERM);
  const [filters, setFilters] = useState({});

  // Live 90s customization toggles so bestie can switch iconic fonts, starfields & cursor sparkles
  const [fontMode, setFontMode] = useState('dotgothic');
  const [bgMode, setBgMode] = useState('neon');
  const [sparklesOn, setSparklesOn] = useState(true);

  const session = useSession();
  const horario = useHorario();
  const courseSearch = useCourseSearch(session.runWithSession);
  const visits = useVisitCounter();

  const sessionReady = Boolean(session.token);

  useEffect(() => {
    document.documentElement.dataset.fontMode = fontMode;
  }, [fontMode]);

  useEffect(() => {
    document.documentElement.dataset.bgMode = bgMode;
  }, [bgMode]);

  useEffect(() => {
    trackOnce(window.matchMedia('(pointer: coarse)').matches ? 'visit_mobile' : 'visit_desktop');
  }, []);

  function handleAddToHorario(section) {
    horario.addSection(section);
    track('horario_add');
  }

  function handleToggleSparkles() {
    if (sparklesOn) trackOnce('sparkles_off');
    setSparklesOn(!sparklesOn);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!sessionReady) return;
    courseSearch.search({ subjectCourse, term, filters });
  }

  return (
    <div className="shrine-shell">
      <SparkleTrail enabled={sparklesOn} />

      {/* CLASSIC 1998 SCROLLING MARQUEE TICKER */}
      <div className="marquee-bar" role="region" aria-label="Ticker Neocities">
        <img src="/gifs/90s-badge-new-oval.gif" alt="NEW!" className="marquee-bar__badge" />
        <div className="marquee-bar__viewport">
          <div className="marquee-bar__track">
            <span>
              ★ BIENVENIDA A UCHIDDENHORARIO.NEOCITIES.ORG ★ BUSCADOR SECRETO DE RAMOS UC [EDICIÓN NIGHTCORE 1998] ★
            </span>
            <img src="/gifs/90s-music-note-spin.gif" alt="" />
            <span>
              ⚡ EXPLOSION!! ARMA TU HORARIO SIN QUEDARTE SIN CUPOS COMO AQUA ⚡ BEST VIEWED IN NETSCAPE 4.0 AT 800x600 ⚡
            </span>
            <img src="/gifs/90s-music-note-spin.gif" alt="" />
            <span>
              ★ BIENVENIDA A UCHIDDENHORARIO.NEOCITIES.ORG ★ BUSCADOR SECRETO DE RAMOS UC [EDICIÓN NIGHTCORE 1998] ★
            </span>
          </div>
        </div>
        <img src="/gifs/90s-badge-new-oval.gif" alt="NEW!" className="marquee-bar__badge" />
      </div>

      {/* HERO SHRINE WIN98 WINDOW */}
      <header className="win98-window hero-shrine">
        <div className="win98-window__titlebar">
          <span className="win98-window__title">
            ★ C:\NEOCITIES\UCHIDDENHORARIO\INDEX.HTM -- [KONOSUBA NIGHTCORE SHRINE]
          </span>
          <span className="win98-window__controls" aria-hidden="true">
            <span className="win98-window__ctrl-btn">_</span>
            <span className="win98-window__ctrl-btn">□</span>
            <span className="win98-window__ctrl-btn">×</span>
          </span>
        </div>

        <div className="hero-shrine__inner">
          <div className="hero-shrine__gif-frame">
            <img src="/gifs/konosuba-megumin-dance.gif" alt="Megumin and Chomusuke dancing" />
            <span className="hero-shrine__gif-caption">★ MEGUMIN &amp; CHOMUSUKE ★</span>
          </div>

          <div className="hero-shrine__center">
            <div className="hero-shrine__title-row">
              <img src="/gifs/90s-sparkle-blue.gif" alt="" className="hero-shrine__sparkle" />
              <h1 className="hero-shrine__title">uchiddenhorario</h1>
              <img src="/gifs/90s-sparkle-blue.gif" alt="" className="hero-shrine__sparkle" />
            </div>

            <p className="hero-shrine__subtitle">
              <img src="/gifs/90s-badge-new-star.gif" alt="NEW!" className="hero-shrine__new-badge" />
              <span>★ Buscador ultra-rápido de secciones y horarios UC · Nightcore 1998 Edition ★</span>
            </p>

            <img
              src="/gifs/90s-divider-pink-glitter.gif"
              alt="Pink 90s glitter flourish"
              className="hero-shrine__glitter-divider"
            />
          </div>

          <div className="hero-shrine__gif-frame">
            <img src="/gifs/konosuba-party-dance.gif" alt="Konosuba party dancing" />
            <span className="hero-shrine__gif-caption">★ AXEL PARTY OP DANCE ★</span>
          </div>
        </div>

        {/* LIVE 90s FONT, STARFIELD, SPARKLE & VISITOR COUNTER BAR */}
        <div className="retro-toolbar">
          <div className="retro-toolbar__group">
            <span className="retro-toolbar__label">FONT:</span>
            {FONT_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`btn-90s btn-90s--sm ${
                  fontMode === item.id ? 'btn-90s--pink btn-90s--pressed' : ''
                }`}
                onClick={() => setFontMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="retro-toolbar__group">
            <span className="retro-toolbar__label">SKY:</span>
            {BG_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`btn-90s btn-90s--sm ${
                  bgMode === item.id ? 'btn-90s--cyan btn-90s--pressed' : ''
                }`}
                onClick={() => setBgMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="retro-toolbar__group">
            <button
              type="button"
              className={`btn-90s btn-90s--sm ${
                sparklesOn ? 'btn-90s--yellow btn-90s--pressed' : ''
              }`}
              onClick={handleToggleSparkles}
            >
              ✨ SPARKLES: {sparklesOn ? 'ON' : 'OFF'}
            </button>
            <div
              className="hit-counter"
              title={
                visits.status === 'live'
                  ? 'Contador global en vivo de visitas Neocities'
                  : 'Contador global (servidor sin conexión)'
              }
            >
              <span className="hit-counter__label">
                {visits.status === 'live' ? '● HITS' : 'HITS'}
              </span>
              <span>{visits.formatted}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="gif-divider gif-divider--thin">
        <img src="/gifs/90s-divider-rainbow-thin.gif" alt="" />
      </div>

      {/* MAIN 2-COLUMN NEOCITIES SHRINE GRID */}
      <div className="shrine-grid">
        <NeocitiesSidebar horarioCount={horario.entries.length} />

        <div className="shrine-main">
          {/* SESSION ERROR WITH AQUA CRYING */}
          {session.status === 'error' && (
            <div className="banner banner--danger" role="alert">
              <img
                src="/gifs/konosuba-aqua-cry.gif"
                alt="Aqua crying over connection error"
                className="banner__gif"
              />
              <div className="banner__content">
                <span className="banner__tag">⚠ AQUA ROMPIÓ LA CONEXIÓN AL SERVIDOR ⚠</span>
                <span>
                  {session.error} Recarga la página para intentarlo de nuevo.
                </span>
              </div>
            </div>
          )}

          {/* SEARCH TERMINAL WIN98 WINDOW */}
          {sessionReady && (
            <section className="win98-window">
              <div className="win98-window__titlebar">
                <span className="win98-window__title">🔍 BANNER_UC_SEARCH.EXE -- BUSCADOR DE RAMOS</span>
                <span className="win98-window__controls" aria-hidden="true">
                  <span className="win98-window__ctrl-btn">_</span>
                  <span className="win98-window__ctrl-btn">□</span>
                  <span className="win98-window__ctrl-btn">×</span>
                </span>
              </div>
              <div className="win98-window__body">
                <div className="search-window__helper">
                  <img src="/gifs/konosuba-megumin-fly.gif" alt="Megumin flying with staff" />
                  <span>
                    Escribe una sigla (ej: <strong>IIC2133</strong>, <strong>MAT1630</strong>) o usa los filtros
                    avanzados para lanzar un <strong>EXPLOSION</strong> de secciones UC ✨
                  </span>
                </div>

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
              </div>
            </section>
          )}

          {/* LOADING EXPLOSION STATE */}
          {courseSearch.status === 'loading' && (
            <div className="explosion-loader" role="status">
              <img src="/gifs/konosuba-explosion-stars.gif" alt="Megumin casting Explosion" />
              <div className="explosion-loader__text">
                ★ EXPLOSION!! ★
                <br />
                CONJURANDO SECCIONES DE BANNER UC...
              </div>
            </div>
          )}

          {courseSearch.status === 'authExpired' && (
            <div className="banner banner--warn" role="status">
              <img
                src="/gifs/konosuba-darkness-shy.gif"
                alt="Darkness flustered"
                className="banner__gif"
              />
              <div className="banner__content">
                <span className="banner__tag">⚡ SESIÓN RENOVADA ⚡</span>
                <span>
                  {courseSearch.errorMessage || 'Tu sesión anónima expiró, se creó una nueva.'}
                </span>
              </div>
            </div>
          )}

          {courseSearch.status === 'error' && (
            <div className="banner banner--danger" role="alert">
              <img
                src="/gifs/konosuba-aqua-cry.gif"
                alt="Aqua crying"
                className="banner__gif"
              />
              <div className="banner__content">
                <span className="banner__tag">💥 FALLO CRÍTICO EN LA BÚSQUEDA 💥</span>
                <span>{courseSearch.errorMessage || 'Algo falló buscando el ramo.'}</span>
              </div>
            </div>
          )}

          {/* SEARCH RESULTS ARCHIVE */}
          {courseSearch.sections !== null && courseSearch.status === 'idle' && (
            <main className="win98-window">
              <div className="win98-window__titlebar">
                <span className="win98-window__title">
                  📜 RESULTADOS_DEL_GREMIO.TXT ({courseSearch.sections.length}/{courseSearch.totalCount})
                </span>
                <span className="win98-window__controls" aria-hidden="true">
                  <span className="win98-window__ctrl-btn">_</span>
                  <span className="win98-window__ctrl-btn">×</span>
                </span>
              </div>
              <div className="win98-window__body results">
                {courseSearch.sections.length === 0 ? (
                  <div className="empty-state">
                    <img
                      src="/gifs/konosuba-aqua-cry.gif"
                      alt="Aqua crying because zero sections found"
                      className="empty-state__gif"
                    />
                    <p>No se encontraron secciones con estos criterios. (0 cupos, igual que Aqua 💀)</p>
                  </div>
                ) : (
                  <>
                    <div className="results__summary-bar">
                      <p className="results__summary">
                        ★ Mostrando {courseSearch.sections.length} de {courseSearch.totalCount}{' '}
                        {courseSearch.totalCount === 1 ? 'sección' : 'secciones'} ★
                      </p>
                      <img
                        src="/gifs/konosuba-kazuma-dance.gif"
                        alt="Kazuma dancing"
                        className="results__summary-gif"
                      />
                    </div>
                    {courseSearch.sections.map((section) => (
                      <SectionCard
                        key={section.nrc}
                        section={section}
                        isAdded={horario.addedNrcs.has(section.nrc)}
                        onAddToHorario={handleAddToHorario}
                      />
                    ))}
                  </>
                )}
              </div>
            </main>
          )}

          {/* MI HORARIO SHRINE WIN98 WINDOW */}
          <section className="win98-window horario-section">
            <div className="win98-window__titlebar">
              <span className="win98-window__title">💖 MI_HORARIO_UC_1998.XLS -- SHRINE SEMANAL</span>
              <span className="win98-window__controls" aria-hidden="true">
                <span className="win98-window__ctrl-btn">_</span>
                <span className="win98-window__ctrl-btn">□</span>
                <span className="win98-window__ctrl-btn">×</span>
              </span>
            </div>
            <div className="win98-window__body">
              <div className="horario-header-flair">
                <div className="horario-header-flair__title">
                  <img
                    src="/gifs/90s-sparkle-burst.gif"
                    alt=""
                    className="horario-header-flair__sparkle"
                  />
                  <h2>Mi Horario 💖</h2>
                </div>
                <img
                  src="/gifs/konosuba-megumin-blush.gif"
                  alt="Megumin blushing"
                  className="horario-header-flair__gif"
                />
              </div>

              <HorarioGrid
                entries={horario.entries}
                onRemove={horario.removeSection}
                onColorChange={horario.changeColor}
              />
            </div>
          </section>
        </div>
      </div>

      {/* FOOTER KONOSUBA GIF GALLERY & CLASSIC WEBRING */}
      <footer className="shrine-footer">
        <div className="gif-divider">
          <img src="/gifs/90s-divider-rainbow-3d.gif" alt="" />
        </div>

        <div className="win98-window">
          <div className="win98-window__titlebar">
            <span className="win98-window__title">✨ KONOSUBA_GIF_SHRINE.DIR · AXEL WEBRING ✨</span>
            <span className="win98-window__controls" aria-hidden="true">
              <span className="win98-window__ctrl-btn">×</span>
            </span>
          </div>
          <div className="win98-window__body">
            <div className="gif-gallery-strip">
              {FOOTER_GIFS.map((item) => (
                <figure key={item.src} className="gif-gallery-item" style={{ margin: 0 }}>
                  <img src={item.src} alt={item.label} />
                  <figcaption>
                    <span>{item.label}</span>
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="webring-bar">
              <span>← PREV</span>
              <span>★ UC CHILE ANIME HORARIO WEBRING ★</span>
              <span>RANDOM</span>
              <span>NEXT →</span>
              <span className="webring-bar__meta">
                © 1998-2026 uchiddenhorario.neocities.org · Powered by Megumin&apos;s Explosion &amp; 175 BPM Nightcore
              </span>
            </div>
          </div>
        </div>

        <PrivacyNotice />
      </footer>
    </div>
  );
}

export default App;
