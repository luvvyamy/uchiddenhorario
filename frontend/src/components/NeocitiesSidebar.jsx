import { useEffect, useRef, useState } from 'react';
import { track, trackOnce } from '../lib/telemetry';

// Rotating Axel Town guild cards giving chaotic UC horario energy (100% cancellation-proof!).
const PARTY_DIVAS = [
  {
    name: 'MEGUMIN ★',
    job: 'Arch-Wizard / Crimson Demon',
    gif: '/gifs/konosuba-megumin-blush.gif',
    quote: 'Una vez al día puedo lanzar EXPLOSION sobre ese ramo a las 08:30 AM. No me arrepiento de nada!!',
    statA: 'EXPLOSION: 999',
    statB: 'MANA: 0/1',
  },
  {
    name: 'AQUA 💧',
    job: 'Arch-Priest (Sin Cupos)',
    gif: '/gifs/konosuba-aqua-smug.gif',
    quote: 'Tranquila bestie, mi bendición divina te va a conseguir vacante... ah no, ya se llenó 😭',
    statA: 'INT: 1',
    statB: 'DEUDA: ∞',
  },
  {
    name: 'KAZUMA ⚡',
    job: 'Adventurer / Banner Sniper',
    gif: '/gifs/konosuba-kazuma-dance.gif',
    quote: 'Con pura suerte estadística logré tomar la sección 1 sin ventanas de 5 horas en San Joaquín!!',
    statA: 'LUCK: 999',
    statB: 'VIBE: SLAY',
  },
  {
    name: 'DARKNESS 🛡️',
    job: 'Crusader / Fan de Choques',
    gif: '/gifs/konosuba-darkness-happy.gif',
    quote: '¿Tres pruebas el mismo día y dos ramos que topan en horario? Qué... qué castigo tan delicioso!!',
    statA: 'DEF: 999',
    statB: 'ACC: 0%',
  },
  {
    name: 'EXPLOSION!! 🔥',
    job: 'Daily Horario Ritual',
    gif: '/gifs/konosuba-explosion-blast.gif',
    quote: 'Cuando por fin armas un horario sin ventanas de 4 horas en San Joaquín: BAKURETSU LA LA LA!!',
    statA: 'BPM: 175',
    statB: 'GLITTER: MAX',
  },
];

const NIGHTCORE_SRC = '/audio/nightcore-2010s-mix.mp3';

// Seconds of song actually heard, so skipping ahead with the slider doesn't count as listening.
function secondsHeard(audio) {
  let total = 0;
  for (let i = 0; i < audio.played.length; i += 1) total += audio.played.end(i) - audio.played.start(i);
  return total;
}

function formatTrackTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function NeocitiesSidebar({ horarioCount }) {
  const [divaIndex, setDivaIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.45);
  const audioRef = useRef(null);

  const activeDiva = PARTY_DIVAS[divaIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  async function handleTogglePlay() {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
        trackOnce('song_play');
      } catch {
        setIsPlaying(false);
      }
    }
  }

  function handleStopTrack() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);
  }

  function handleSeek(event) {
    const nextSec = Number(event.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = nextSec;
    }
    setCurrentTime(nextSec);
  }

  function handleTimeUpdate(event) {
    const audio = event.currentTarget;
    setCurrentTime(audio.currentTime);
    if (secondsHeard(audio) >= 30) trackOnce('song_30s');
  }

  function cycleDiva() {
    track('next_gif');
    setDivaIndex((prev) => (prev + 1) % PARTY_DIVAS.length);
  }

  return (
    <aside className="shrine-sidebar" aria-label="Neocities Konosuba Sidebar">
      {/* GUILD CARD MASCOT BOX */}
      <section className="win98-window">
        <div className="win98-window__titlebar">
          <span className="win98-window__title">★ GUILD_CARD.EXE</span>
          <span className="win98-window__controls" aria-hidden="true">
            <span className="win98-window__ctrl-btn">_</span>
            <span className="win98-window__ctrl-btn">×</span>
          </span>
        </div>
        <div className="win98-window__body mascot-card">
          <div className="mascot-card__frame">
            <img
              src={activeDiva.gif}
              alt={activeDiva.name}
              className="mascot-card__gif"
            />
            <img
              src="/gifs/90s-sparkle-blue.gif"
              alt=""
              className="mascot-card__sparkle-corner"
            />
          </div>
          <div className="mascot-card__name">{activeDiva.name}</div>
          <p className="mascot-card__class">{activeDiva.job}</p>
          <p className="mascot-card__quote">“{activeDiva.quote}”</p>
          <div className="mascot-card__stats">
            <span className="mascot-card__stat">{activeDiva.statA}</span>
            <span className="mascot-card__stat">{activeDiva.statB}</span>
            <span className="mascot-card__stat">RAMOS: {horarioCount}</span>
            <span className="mascot-card__stat">YEAR: 1998</span>
          </div>
          <button
            type="button"
            className="btn-90s btn-90s--pink"
            style={{ width: '100%' }}
            onClick={cycleDiva}
          >
            ★ NEXT KONOSUBA GIF ★
          </button>
        </div>
      </section>

      {/* NIGHTCORE WINAMP MP3 PLAYER */}
      <section className="win98-window">
        <div className="win98-window__titlebar">
          <span className="win98-window__title">♪ NIGHTCORE_AMP.MP3</span>
          <span className="win98-window__controls" aria-hidden="true">
            <span className="win98-window__ctrl-btn">_</span>
            <span className="win98-window__ctrl-btn">×</span>
          </span>
        </div>
        <div className="win98-window__body nightcore-player">
          <audio
            ref={audioRef}
            src={NIGHTCORE_SRC}
            loop
            preload="metadata"
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => setIsPlaying(false)}
          />

          <div className="nightcore-player__lcd">
            <div className="nightcore-player__track">
              <img src="/gifs/90s-music-note-spin.gif" alt="" />
              <div className="nightcore-player__marquee">
                <span
                  className={`nightcore-player__marquee-text ${
                    isPlaying ? 'nightcore-player__marquee-text--playing' : ''
                  }`}
                >
                  ★ Nightcore Mix But It&apos;s 2010s Again - Throwback Nostalgia Nightcore Songs ★
                </span>
              </div>
            </div>

            <div className="nightcore-player__time-row">
              <span>{isPlaying ? '▶ PLAYING' : '❚❚ PAUSED'}</span>
              <span>
                {formatTrackTime(currentTime)} / {formatTrackTime(duration)}
              </span>
            </div>

            <div
              className={`nightcore-player__eq ${
                isPlaying ? 'nightcore-player__eq--playing' : ''
              }`}
              aria-hidden="true"
            >
              {Array.from({ length: 12 }, (_, idx) => (
                <span key={idx} className="nightcore-player__bar" />
              ))}
            </div>
          </div>

          <input
            type="range"
            className="nightcore-player__slider"
            aria-label="Posición de la canción Nightcore"
            min={0}
            max={duration || 100}
            step={1}
            value={Math.min(currentTime, duration || 100)}
            onChange={handleSeek}
          />

          <div className="nightcore-player__controls">
            <button
              type="button"
              className={`btn-90s btn-90s--sm ${
                isPlaying ? 'btn-90s--cyan btn-90s--pressed' : 'btn-90s--lime'
              }`}
              onClick={handleTogglePlay}
            >
              {isPlaying ? '❚❚ PAUSE' : '▶ PLAY MIX'}
            </button>
            <button
              type="button"
              className="btn-90s btn-90s--sm btn-90s--yellow"
              style={{ flex: '0 0 auto' }}
              onClick={handleStopTrack}
              aria-label="Detener música"
              title="Stop & rewind"
            >
              ■
            </button>
          </div>

          <label className="nightcore-player__vol">
            <span>VOL {Math.round(volume * 100)}%</span>
            <input
              type="range"
              className="nightcore-player__slider"
              aria-label="Volumen Nightcore"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
            />
          </label>

          <img
            src="/gifs/90s-music-notes-pastel.gif"
            alt="Dancing 90s music notes"
            className="nightcore-player__notes"
          />
        </div>
      </section>

      {/* 88x31 NEOCITIES BUTTON WALL */}
      <section className="win98-window">
        <div className="win98-window__titlebar">
          <span className="win98-window__title">✦ 88x31 BLINKIES</span>
          <span className="win98-window__controls" aria-hidden="true">
            <span className="win98-window__ctrl-btn">×</span>
          </span>
        </div>
        <div className="win98-window__body">
          <div className="blinkies-wall">
            <span className="button-88x31 button-88x31--netscape">NETSCAPE NOW! 4.0</span>
            <span className="button-88x31 button-88x31--konosuba">KONOSUBA SHRINE ★</span>
            <span className="button-88x31 button-88x31--nightcore">NIGHTCORE 24/7 ♪</span>
            <span className="button-88x31 button-88x31--notepad">MADE IN NOTEPAD</span>
            <span className="button-88x31 button-88x31--uc">UC CHILE HORARIO</span>
            <span className="button-88x31 button-88x31--explosion">EXPLOSION APPROVED</span>
          </div>
          <div className="under-construction-wrap">
            <img src="/gifs/90s-under-construction.gif" alt="Under construction 90s badge" />
            <span>★ ALWAYS UPDATING ★</span>
          </div>
        </div>
      </section>
    </aside>
  );
}
