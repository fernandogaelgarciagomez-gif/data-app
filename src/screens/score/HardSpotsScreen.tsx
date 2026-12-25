// Mis compases difíciles (docs/modulos/03-practica.md): una práctica corta con los compases donde más se falla. Cuáles
// son y en qué orden lo decide src/practice/hardSpots.ts; cada paso se toca con ScorePractice.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { fetchContent } from '../../fetchContent';
import { hardMeasures, hardSpots, hardSteps, isMostlyHard, nameMeasures, type HardSpot } from '../../practice/hardSpots';
import { describeSpan, type Hands } from '../../practice/session';
import { useRememberSong } from '../../progress/activeSongLists';
import { songAttempts } from '../../progress/progress';
import { useHardMeasures } from '../../progress/useHardMeasures';
import { scoreUrl } from '../../score/library';
import { parseScore } from '../../score/timeline';
import { useSettingsStore } from '../../state/settingsStore';
import { AdvanceNotice, useAutoAdvance } from '../../ui/AutoAdvance';
import { Bit3D } from '../../ui/Bit3D';
import { Button, ButtonLink } from '../../ui/Button';
import { FullscreenButton } from '../../ui/FullscreenButton';
import { Notice } from '../../ui/Notice';
import { useBitLevel } from '../../ui/useBitLevel';
import { usePianoControl } from '../../ui/usePianoControl';
import { ScorePractice } from './ScorePractice';
import type { PracticeOutcome } from './useTimedPractice';
import { useScoreEntry } from './useScoreEntry';

const MINIMO = 80;
/** Segundos para ver el resultado antes de seguir. */
const ADVANCE_S = 6;
const HAND_TEXT: Record<Hands, string> = { both: '', right: ', mano derecha', left: ', mano izquierda' };

const spotName = (spot: HardSpot) => nameMeasures(spot.hard.map((measure) => measure.number));
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Por qué está en la lista: "Salió mal 2 de las últimas 3 veces". */
function reason(spot: HardSpot): string {
  const { fails, tries } = spot.hard.reduce((worst, measure) => (measure.fails > worst.fails ? measure : worst));
  return tries === 1 ? 'Salió mal la última vez' : `Salió mal en ${fails} de los últimos ${tries} intentos`;
}

type Plan = { spots: HardSpot[]; numbers: number[]; mostly: boolean };

/** `/partituras/:id/dificiles` o `/partituras/mias/:id/dificiles`. */
export function HardSpotsScreen({ imported = false }: { imported?: boolean }) {
  const { id = '' } = useParams();
  const { entry } = useScoreEntry(id, imported);
  const bitLevel = useBitLevel();
  const autoAdvance = useSettingsStore((state) => state.autoAdvance);
  const back = imported ? `/partituras/mias/${id}` : `/partituras/${id}`;
  // La lista se fija al abrir: no cambia mientras se practica
  const [plan, setPlan] = useState<Plan | null | undefined>(undefined);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<'list' | 'play' | 'end'>('list');
  const [index, setIndex] = useState(0);
  const [passed, setPassed] = useState<ReadonlySet<number>>(new Set());
  /** Sube con cada paso superado, para seguir solo. */
  const [solved, setSolved] = useState(0);
  useRememberSong(entry?.id);
  // Los que siguen costando, con lo que se acaba de tocar
  const now = useHardMeasures(entry?.id, plan?.numbers ?? null);

  useEffect(() => {
    setPlan(undefined);
    setPhase('list');
    setIndex(0);
    setPassed(new Set());
    setSolved(0);
    if (!entry) return;
    let cancelled = false;
    const load = async (): Promise<Plan> => {
      const [xml, attempts] = await Promise.all([entry.xml ?? fetchContent(scoreUrl(entry)).then((response) => response.text()), songAttempts(entry.id)]);
      const numbers = [...new Set(parseScore(xml).measures.map((measure) => measure.number))];
      const hard = hardMeasures(attempts, numbers, Date.now());
      return { spots: hardSpots(hard, numbers), numbers, mostly: isMostlyHard(hard, numbers) };
    };
    load().then(
      (next) => !cancelled && setPlan(next),
      () => !cancelled && setPlan(null),
    );
    return () => {
      cancelled = true;
    };
  }, [entry, round]);

  const spots = plan?.spots ?? [];
  const steps = hardSteps(spots);
  const last = index === steps.length - 1;
  const goTo = (next: number) => {
    setSolved(0);
    setIndex(next);
  };
  const advance = () => {
    if (!last) return goTo(index + 1);
    setSolved(0);
    setPhase('end');
  };
  const countdown = useAutoAdvance(autoAdvance && phase === 'play' ? solved : 0, ADVANCE_S, advance);
  // Solo mientras se ve el resultado: antes, la tecla más aguda puede ser una nota de la pieza
  usePianoControl(countdown.left !== null, { onHighest: advance });

  if (entry === null) return <Notice title="No encontramos esa partitura." back={{ to: '/partituras', label: 'Volver a Canciones' }} />;
  if (entry === undefined || plan === undefined) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  if (plan === null) return <Notice title="No se pudieron leer tus compases difíciles." back={{ to: back, label: 'Volver a la canción' }} />;
  if (spots.length === 0) return <Notice title="No tienes compases difíciles en esta canción." back={{ to: back, label: 'Volver a la canción' }} />;

  const title = (
    <>
      <Link to={back} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
        ← {entry.titulo}
      </Link>
      <h1 className="font-titulo text-2xl font-bold celular:text-lg">
        <span className="texto-neon">Mis compases difíciles</span>
      </h1>
    </>
  );
  const left = (spot: HardSpot) => spot.hard.map((measure) => measure.number).filter((number) => now?.some((measure) => measure.number === number));

  if (phase !== 'play') {
    const ended = phase === 'end';
    const cleared = spots.every((spot) => left(spot).length === 0);
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {title}
          <div className="ml-auto flex flex-wrap gap-3">
            {ended && !cleared && (
              <Button variant="secondary" onClick={() => setRound((count) => count + 1)}>
                Practicar los que faltan
              </Button>
            )}
            {ended ? <ButtonLink to={back}>Tocar la canción</ButtonLink> : <Button onClick={() => setPhase('play')}>Empezar ▶</Button>}
          </div>
        </header>
        <section className="tarjeta min-h-0 flex-1">
          <div className="tarjeta-cuerpo h-full overflow-y-auto p-5">
            <div className="mx-auto max-w-3xl space-y-4">
            {ended ? (
              <div className="flex items-center gap-4">
                <Bit3D level={bitLevel} intro={cleared ? 'celebrate' : 'cheer'} className="hidden size-32 shrink-0 sm:block" />
                <h2 className="font-titulo text-2xl font-bold">{cleared ? '¡Te salieron todos!' : 'Vas avanzando. Los que faltan se quedan en tu lista.'}</h2>
              </div>
            ) : (
              <p>
                Son los que más te han costado en los últimos 30 días. Cada uno se toca con el compás anterior y el siguiente, en tres pasos: a tu ritmo, despacio con el pulso y a la velocidad de la canción. Un compás sale de tu lista cuando te sale bien dos veces seguidas.
              </p>
            )}
            <ol className="space-y-2">
              {spots.map((spot, i) => {
                const spotDone = ended && left(spot).length === 0;
                return (
                <li key={spot.from} className={`flex items-center gap-3 rounded-md border p-3 ${spotDone ? 'border-ok/50 bg-ok/5' : 'border-linea bg-fondo/40'}`}>
                  <span className={`font-datos text-xl ${spotDone ? 'text-ok' : 'text-acento'}`} aria-hidden="true">
                    {spotDone ? '✓' : i + 1}
                  </span>
                  <span>
                    <strong className="block">{capital(spotName(spot))}</strong>
                    <span className="text-sm text-texto-2">
                      {spotDone ? 'Te salió bien dos veces seguidas.' : ended ? `Todavía te falta: ${nameMeasures(left(spot))}.` : `${reason(spot)}. Tocas ${describeSpan(spot)}${HAND_TEXT[spot.hands]}.`}
                    </span>
                  </span>
                </li>
                );
              })}
            </ol>
            {plan.mostly && !ended && (
              <p className="text-sm text-texto-2">
                Te cuesta más de la mitad de la canción. Quizá te ayude más{' '}
                <Link to={`${back}/leccion`} className="text-primario hover:underline">
                  Aprender paso a paso
                </Link>
                .
              </p>
            )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  const step = steps[index];
  const spot = spots[step.spot];
  const done = passed.has(index);
  const onResult = (outcome: PracticeOutcome) => {
    if (!outcome.passed) return;
    setPassed((current) => new Set(current).add(index));
    setSolved((count) => count + 1);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 celular:gap-2">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {title}
          <span className="ml-auto">
            <FullscreenButton />
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-1.5 flex-1 gap-1">
            {steps.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Paso ${i + 1}`}
                onClick={() => goTo(i)}
                className={`flex-1 rounded-full transition ${i === index ? 'bg-acento shadow-[0_0_8px_var(--color-acento)]' : passed.has(i) ? 'bg-primario' : 'bg-linea'}`}
              />
            ))}
          </div>
          <span className="font-datos text-sm text-texto-2">
            Paso {index + 1} de {steps.length}
          </span>
        </div>
      </header>

      <ScorePractice
        key={index}
        entry={entry}
        lockedMode={step.mode}
        hands={spot.hands}
        span={{ from: spot.from, to: spot.to }}
        speed={step.speed}
        minimo={MINIMO}
        cancion={false}
        autoStart={autoAdvance && index > 0}
        onResult={onResult}
        header={
          <p className="text-sm">
            <strong>{capital(spotName(spot))}</strong>
            <span className="text-texto-2">
              {' '}
              · tocas {describeSpan(spot)}
              {HAND_TEXT[spot.hands]} · necesitas {MINIMO} %
            </span>
            {done && <span className="ml-2 text-ok">✓ Superado</span>}
          </p>
        }
      />

      <div className="flex items-center justify-between gap-3 celular:gap-2">
        <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
          ◀ Anterior
        </Button>
        {autoAdvance && <AdvanceNotice countdown={countdown} action="Sigue" help="En el piano: la tecla más grave empieza o repite; al ver tu resultado, la más aguda avanza." />}
        <div className="flex gap-3 celular:gap-2">
          {!done && (
            <Button variant="secondary" onClick={advance}>
              Saltar paso
            </Button>
          )}
          <Button onClick={advance} disabled={!done}>
            {last ? 'Terminar ✓' : 'Siguiente ▶'}
          </Button>
        </div>
      </div>
    </div>
  );
}
