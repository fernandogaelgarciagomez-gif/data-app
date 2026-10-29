import { useEffect, useMemo, useRef, useState } from 'react';
import { midiBus } from '../midi/bus';
import type { ActiveNote } from '../state/keysStore';
import { layoutKeys } from './VirtualKeyboard';

type Beam = {
  id: number;
  midi: number;
  start: number;
  velocity: number;
  /** Altura al soltar la tecla, de 0 a 1; null mientras se sostiene. */
  releasedHeight: number | null;
};

const GROW_MS = 1800; // tiempo que tarda un haz en llenar el escenario si mantienes la tecla
const FLOAT_MS = 1400; // duración de la animación "subir-haz" en index.css
const MIN_HEIGHT = 0.1;
const MAX_BEAMS = 48;

let nextId = 0;

/**
 * Escenario sobre el teclado: cada nota lanza un haz de luz que crece mientras
 * sostienes la tecla y sale flotando hacia arriba cuando la sueltas.
 */
export function NoteBeams({
  low,
  high,
  active,
  heightClass = 'h-[clamp(90px,11vw,150px)]',
}: {
  low: number;
  high: number;
  active: Record<number, ActiveNote>;
  heightClass?: string;
}) {
  const keys = useMemo(() => new Map(layoutKeys(low, high).map((key) => [key.midi, key])), [low, high]);
  const octaveLines = useMemo(() => [...keys.values()].filter((key) => key.midi % 12 === 0), [keys]);
  const [beams, setBeams] = useState<Beam[]>([]);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        setBeams((current) => [
          ...current.slice(-MAX_BEAMS),
          { id: nextId++, midi: event.midi, start: performance.now(), velocity: event.velocity, releasedHeight: null },
        ]);
      }),
    [],
  );

  // Una nota que ya no está activa (se soltó o se desconectó el teclado) suelta su haz.
  useEffect(() => {
    setBeams((current) => {
      let changed = false;
      const next = current.map((beam) => {
        if (beam.releasedHeight !== null || beam.midi in active) return beam;
        changed = true;
        const grown = Math.min(1, (performance.now() - beam.start) / GROW_MS);
        return { ...beam, releasedHeight: Math.max(MIN_HEIGHT, grown) };
      });
      return changed ? next : current;
    });
  }, [active]);

  const remove = (id: number) => setBeams((current) => current.filter((beam) => beam.id !== id));

  // Respaldo: si la pestaña está en segundo plano, el navegador puede no avisar que terminó la animación.
  const scheduled = useRef(new Map<number, number>());
  useEffect(() => {
    for (const beam of beams) {
      if (beam.releasedHeight !== null && !scheduled.current.has(beam.id)) {
        scheduled.current.set(beam.id, window.setTimeout(() => {
          scheduled.current.delete(beam.id);
          remove(beam.id);
        }, FLOAT_MS + 200));
      }
    }
  }, [beams]);
  useEffect(() => {
    const timers = scheduled.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden rounded-t-lg border border-b-0 border-linea bg-gradient-to-b from-fondo/20 to-superficie/70 px-1`}
      aria-hidden="true"
    >
      {/* Mismo relleno que el teclado, para que cada haz quede justo sobre su tecla */}
      <div className="relative h-full w-full">
      {/* Guías de octava */}
      {octaveLines.map((key) => (
        <span key={key.midi} className="absolute inset-y-0 w-px bg-primario/10" style={{ left: `${key.left}%` }} />
      ))}
      {beams.map((beam) => {
        const key = keys.get(beam.midi);
        if (!key) return null;
        const width = key.width * (key.black ? 0.9 : 0.72);
        const released = beam.releasedHeight !== null;
        return (
          <span
            key={beam.id}
            className={`haz ${released ? 'haz-soltado' : ''}`}
            style={{
              left: `${key.left + (key.width - width) / 2}%`,
              width: `${width}%`,
              opacity: 0.55 + (beam.velocity / 127) * 0.45,
              height: released ? `${beam.releasedHeight! * 100}%` : undefined,
              animation: released ? undefined : `crecer-haz ${GROW_MS}ms linear forwards`,
            }}
            onAnimationEnd={(event) => {
              if (event.animationName === 'subir-haz') remove(beam.id);
            }}
          />
        );
      })}
      </div>
      {/* Línea de impacto */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-secundario/80 to-transparent" />
    </div>
  );
}
