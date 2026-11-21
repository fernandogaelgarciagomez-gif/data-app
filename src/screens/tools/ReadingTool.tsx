// Lectura a primera vista (docs/modulos/08-herramientas.md): "Encuentra la nota" contrarreloj y estadísticas por nota.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { nextReadingNote } from '../../lessons/notes';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { StaticStaff } from '../../score/StaticStaff';
import { useSettingsStore } from '../../state/settingsStore';
import { readStored, writeStored } from '../../state/storage';
import { READING_SECONDS, readingNotes, readingStats, staffNote, type ReadingClef, type ReadingHit, type ReadingLevel } from '../../tools/reading';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';

const bestKey = (clef: ReadingClef, level: ReadingLevel) => `data.lectura.mejor.${clef}.${level}`;

export function ReadingTool() {
  const naming = useSettingsStore((state) => state.naming);
  const [clef, setClef] = useState<ReadingClef>('sol');
  const [level, setLevel] = useState<ReadingLevel>('posicion');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [target, setTarget] = useState(60);
  const [left, setLeft] = useState(READING_SECONDS);
  const [hits, setHits] = useState<ReadingHit[]>([]);
  const [miss, setMiss] = useState<number | null>(null);
  const shownAt = useRef(0);
  const latest = useRef({ phase, target });
  latest.current = { phase, target };
  const pool = useMemo(() => readingNotes(clef, level), [clef, level]);
  const best = Number(readStored(bestKey(clef, level)) ?? 0);
  const score = hits.filter((hit) => hit.ok).length;

  const show = useCallback(
    (previous: number | null) => {
      setTarget(nextReadingNote(pool, previous));
      shownAt.current = performance.now();
    },
    [pool],
  );

  const start = () => {
    setHits([]);
    setMiss(null);
    setLeft(READING_SECONDS);
    setPhase('playing');
    show(null);
  };

  // Cuenta regresiva
  useEffect(() => {
    if (phase !== 'playing') return;
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const remaining = READING_SECONDS - Math.floor((performance.now() - startedAt) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) setPhase('over');
    }, 200);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Guarda el mejor resultado al terminar
  useEffect(() => {
    if (phase === 'over' && score > best) writeStored(bestKey(clef, level), String(score));
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- solo al terminar la ronda, con los aciertos de ese momento
  }, [phase]);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const { phase: current, target: note } = latest.current;
        if (current !== 'playing') return;
        if (event.midi === note) {
          setHits((list) => [...list, { midi: note, ms: event.t - shownAt.current, ok: true }]);
          setMiss(null);
          show(note);
        } else {
          setHits((list) => [...list, { midi: note, ms: 0, ok: false }]);
          setMiss(event.midi);
        }
      }),
    [show],
  );

  const stats = readingStats(hits).slice(0, 5);
  const staff = useMemo(() => ({ clave: clef, notas: [staffNote(target)] }), [clef, target]);

  return (
    <div className="space-y-3">
      <Card title="Encuentra la nota">
        <div className="mb-5 flex flex-wrap items-end gap-4">
          <Toggle
            label="Clave"
            value={clef}
            onChange={(value) => {
              setClef(value);
              setPhase('ready');
            }}
            options={[
              { value: 'sol', text: 'Sol' },
              { value: 'fa', text: 'Fa' },
            ]}
          />
          <Toggle
            label="Notas"
            value={level}
            onChange={(value) => {
              setLevel(value);
              setPhase('ready');
            }}
            options={[
              { value: 'posicion', text: 'Posición de Do' },
              { value: 'amplio', text: 'Todo el pentagrama' },
            ]}
          />
          <Button onClick={start}>{phase === 'playing' ? 'Empezar de nuevo' : '▶ Empezar'}</Button>
        </div>

        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
          {/* data-nota: la nota del pentagrama, para las pruebas de interfaz (el dibujo no se puede leer) */}
          <div data-nota={phase === 'playing' ? target : undefined}>
            {phase === 'ready' ? (
              <p className="text-texto-2">
                Tienes {READING_SECONDS} segundos. Toca en tu teclado la nota del pentagrama, en su octava exacta. Cada acierto trae otra nota.
                {clef === 'fa' && ' Con el teclado de la computadora, baja de octava con Z.'}
              </p>
            ) : (
              <StaticStaff staff={staff} />
            )}
            <div className="min-h-8 text-center" aria-live="polite">
              {phase === 'playing' && miss !== null && <p className="text-tarde">Esa fue {noteName(miss, naming)}. Busca otra vez.</p>}
              {phase === 'over' && (
                <p className="font-titulo text-xl text-ok">
                  ¡Tiempo! Leíste {score} {score === 1 ? 'nota' : 'notas'}.{score > best && best > 0 ? ' ¡Nuevo récord!' : ''}
                </p>
              )}
            </div>
          </div>
          <div className="space-y-2 rounded-md border border-linea bg-fondo/40 p-4 text-center">
            <p className="etiqueta">Tiempo</p>
            <p className="font-datos text-4xl text-acento">{left}s</p>
            <p className="etiqueta mt-2">Aciertos</p>
            <p className="font-datos text-3xl">{score}</p>
            <p className="text-sm text-texto-2">Récord en esta computadora: {Math.max(best, phase === 'over' ? score : 0)}</p>
          </div>
        </div>

        {phase === 'over' && stats.length > 0 && (
          <div className="mt-5">
            <p className="etiqueta mb-2">Las notas que más te costaron</p>
            <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {stats.map((stat) => (
                <li key={stat.midi} className="flex justify-between rounded border border-linea px-3 py-2 font-datos text-sm">
                  <span>{noteName(stat.midi, naming)}</span>
                  <span className="text-texto-2">
                    {Number.isFinite(stat.averageMs) ? `${(stat.averageMs / 1000).toFixed(1)} s` : 'sin acierto'}
                    {stat.errors > 0 ? ` · ${stat.errors} ${stat.errors === 1 ? 'error' : 'errores'}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      <LiveKeyboard compact />
    </div>
  );
}
