import { useEffect, useRef, useState, type ReactNode } from 'react';
import { playNote } from '../../audio/output';
import { unlockAudio } from '../../audio/piano';
import { playTake, type TakeNote } from '../../practice/playback';
import { describeSpan, SUGGESTED_SPEED, type MeasureScore } from '../../practice/session';
import { Bit3D } from '../../ui/Bit3D';
import { Button } from '../../ui/Button';
import { useBitLevel } from '../../ui/useBitLevel';

export function Stars({ count }: { count: number }) {
  return (
    <span className="font-datos text-3xl tracking-widest" aria-label={`${count} de 3 estrellas`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < count ? 'text-tarde drop-shadow-[0_0_8px_var(--color-tarde)]' : 'text-linea'}>
          ★
        </span>
      ))}
    </span>
  );
}

export type Stat = { label: string; value: ReactNode; className?: string };

function measureColor(score: number | null): string {
  if (score === null) return 'border-linea bg-fondo/40 text-texto-2';
  if (score >= 0.95) return 'border-ok/70 bg-ok/20 text-ok';
  if (score >= 0.8) return 'border-acento/60 bg-acento/15 text-acento';
  if (score >= 0.5) return 'border-tarde/70 bg-tarde/15 text-tarde';
  return 'border-error/70 bg-error/20 text-error';
}

/** Mapa de compases: un cuadro por compás coloreado por aciertos; clic → practicar ese compás en loop. */
function MeasureMap({ map, onPractice }: { map: MeasureScore[]; onPractice: (from: number, to: number) => void }) {
  return (
    <div>
      <p className="etiqueta mb-2">Mapa de compases · clic para practicar uno</p>
      <div className="flex flex-wrap gap-1.5">
        {map.map((measure) => (
          <button
            key={measure.number}
            type="button"
            onClick={() => onPractice(measure.number, measure.number)}
            title={measure.score === null ? `Compás ${measure.number}: sin notas` : `Compás ${measure.number}: ${Math.round(measure.score * 100)} %`}
            className={`flex size-12 flex-col items-center justify-center rounded border font-datos text-sm leading-tight transition hover:scale-110 ${measureColor(measure.score)}`}
          >
            <span className="opacity-70">{measure.number}</span>
            <span>{measure.score === null ? '–' : Math.round(measure.score * 100)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

type ResultsPanelProps = {
  passed: boolean;
  stars: number;
  precision: number;
  stats: Stat[];
  map?: MeasureScore[];
  span?: { from: number; to: number } | null;
  /** Línea de comparación con el mejor intento. */
  best?: ReactNode;
  /** Para escuchar la pasada y compararla con la partitura (solo en modo tiempo). */
  take?: { mine: TakeNote[]; ideal: TakeNote[] };
  /** Opciones para quien se atoró en una lección. */
  help?: ReactNode;
  onRetry: () => void;
  onClose: () => void;
  onPractice?: (from: number, to: number, speed?: number) => void;
};

/** Escuchar lo que tocaste y cómo va la partitura, uno tras otro, para oír la diferencia. */
function ListenButtons({ take }: { take: { mine: TakeNote[]; ideal: TakeNote[] } }) {
  const [playing, setPlaying] = useState<'mine' | 'ideal' | null>(null);
  const stop = useRef<(() => void) | null>(null);

  const halt = () => {
    stop.current?.();
    stop.current = null;
    setPlaying(null);
  };
  // Al cerrar el resultado o volver a tocar, se calla
  useEffect(() => halt, []);

  const listen = (which: 'mine' | 'ideal') => {
    const same = playing === which;
    halt();
    if (same) return;
    setPlaying(which);
    void unlockAudio().then(() => {
      stop.current = playTake(take[which], (midi, velocity, on) => playNote(midi, velocity, on), () => {
        stop.current = null;
        setPlaying(null);
      });
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="etiqueta">Escuchar</span>
      <Button variant="secondary" className="px-3! py-1.5!" onClick={() => listen('mine')} disabled={take.mine.length === 0} aria-pressed={playing === 'mine'} data-sonido="no">
        {playing === 'mine' ? '■ Detener' : '▶ Mi pasada'}
      </Button>
      <Button variant="secondary" className="px-3! py-1.5!" onClick={() => listen('ideal')} aria-pressed={playing === 'ideal'} data-sonido="no">
        {playing === 'ideal' ? '■ Detener' : '▶ Cómo va'}
      </Button>
    </div>
  );
}

/** Bit celebra con 3 estrellas y da ánimo con menos de 60 % (docs/modulos/11-mascota-y-narracion.md). */
export function resultIntro(stars: number, precision: number) {
  return stars === 3 ? 'celebrate' : precision < 0.6 ? 'cheer' : 'wave';
}

export function ResultsPanel({ passed, stars, precision, stats, map, span, best, take, help, onRetry, onClose, onPractice }: ResultsPanelProps) {
  const level = useBitLevel();
  return (
    <section className="tarjeta w-full max-w-3xl" aria-labelledby="resultado">
      <div className="tarjeta-cuerpo space-y-4 p-5 celular:p-3">
        {/* Primero la ayuda: en la laptop el resultado no cabe completo y abajo nadie la vería */}
        {help}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <Bit3D level={level} intro={resultIntro(stars, precision)} className="-my-3 hidden size-32 shrink-0 sm:block" />
          <div>
            <p className="etiqueta">Resultado</p>
            <h2 id="resultado" className="font-titulo text-2xl font-bold">
              {passed ? '¡Lo lograste!' : 'Casi. Vamos otra vez, sin prisa.'}
            </h2>
            <Stars count={stars} />
          </div>
          <div>
            <p className="etiqueta">Precisión</p>
            <p className="texto-neon font-datos text-4xl">{Math.round(precision * 100)}%</p>
            {best && <p className="font-datos text-sm text-texto-2">{best}</p>}
          </div>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 font-datos">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="etiqueta">{stat.label}</dt>
                <dd className={`text-2xl ${stat.className ?? ''}`}>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {map && onPractice && <MeasureMap map={map} onPractice={onPractice} />}

        {take && <ListenButtons take={take} />}

        {span && onPractice && (
          <p className="text-sm">
            Fallaste más en <span className="text-acento">{describeSpan(span)}</span>. ¿Practicamos solo{' '}
            {span.from === span.to ? 'ese' : 'esos'} al {SUGGESTED_SPEED} %?{' '}
            <button type="button" className="text-primario underline-offset-2 hover:underline" onClick={() => onPractice(span.from, span.to, SUGGESTED_SPEED)}>
              Sí, practicar en loop
            </button>
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button onClick={onRetry}>Otra vez</Button>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </section>
  );
}
