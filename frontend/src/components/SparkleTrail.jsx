import { useEffect, useRef, useState } from 'react';

// Classic 1998 GeoCities cursor glitter glyphs and neon shades, serving pure nostalgia.
const SLAY_GLYPHS = ['✦', '★', '✧', '💖', '⚡', '✿', '⋆'];
const NEON_SHADES = ['#ff2ae0', '#00f5ff', '#fff01f', '#39ff14', '#ff8ef0', '#ffffff'];

export function SparkleTrail({ enabled }) {
  const [sparkles, setSparkles] = useState([]);
  const lastSpawnRef = useRef(0);
  const nextIdRef = useRef(1);

  useEffect(() => {
    if (!enabled) {
      setSparkles([]);
      return;
    }

    function handlePointerMove(event) {
      const now = performance.now();
      // Throttle so the browser stays buttery smooth while serving glitter realness.
      if (now - lastSpawnRef.current < 42) return;
      lastSpawnRef.current = now;

      const id = nextIdRef.current++;
      const glyph = SLAY_GLYPHS[id % SLAY_GLYPHS.length];
      const color = NEON_SHADES[id % NEON_SHADES.length];
      const jitterX = ((id * 17) % 18) - 9;
      const jitterY = ((id * 13) % 18) - 9;

      setSparkles((prev) => [
        ...prev.slice(-22),
        {
          id,
          x: event.clientX + jitterX,
          y: event.clientY + jitterY,
          glyph,
          color,
        },
      ]);

      window.setTimeout(() => {
        setSparkles((prev) => prev.filter((item) => item.id !== id));
      }, 780);
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [enabled]);

  if (!enabled || sparkles.length === 0) return null;

  return (
    <div className="sparkle-layer" aria-hidden="true">
      {sparkles.map((sparkle) => (
        <span
          key={sparkle.id}
          className="sparkle-particle"
          style={{
            left: `${sparkle.x}px`,
            top: `${sparkle.y}px`,
            color: sparkle.color,
          }}
        >
          {sparkle.glyph}
        </span>
      ))}
    </div>
  );
}
