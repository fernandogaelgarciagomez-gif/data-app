// Lección automática de cualquier partitura (docs/modulos/03-practica.md, "Lección automática"):
// los pasos los arma src/practice/autoLesson.ts y cada uno se toca con ScorePractice. Los pasos con metrónomo suben una
// escalera de velocidades: al lograr una pasa sola a la siguiente y, tras dos intentos fallidos, baja una.
import { useEffect, useState } from 'react';
import { fetchContent } from '../../fetchContent';
import { Link, useParams } from 'react-router';
import { buildAutoLesson, carryResults, climb, lessonSignature, speedLadder, type AutoLesson, type LadderMove, type LadderState } from '../../practice/autoLesson';
import { useProgressStore } from '../../progress/progress';
import { lessonStars } from '../../progress/rules';
import { scoreUrl } from '../../score/library';
import { parseScore } from '../../score/timeline';
import { useSettingsStore } from '../../state/settingsStore';
import { readStored, writeStored } from '../../state/storage';
import { AdvanceNotice, useAutoAdvance } from '../../ui/AutoAdvance';
import { Bit3D } from '../../ui/Bit3D';
import { Button, ButtonLink } from '../../ui/Button';
import { Notice } from '../../ui/Notice';
import { useBitLevel } from '../../ui/useBitLevel';
import { usePianoControl } from '../../ui/usePianoControl';
import { resultIntro, Stars } from './ResultsPanel';
import { ScorePractice } from './ScorePractice';
import type { PracticeOutcome } from './useTimedPractice';
import { useScoreEntry } from './useScoreEntry';

type StepResult = { stars: number; precision: number };

/** Avance guardado en este navegador, por perfil y partitura. */
type Saved = {
  signature: string;
  index: number;
  results: Record<number, StepResult>;
  /** En qué velocidad de la escalera iba el paso abierto. */
  rung?: number;
};

const BOTTOM: LadderState = { rung: 0, fails: 0 };
/** Segundos para ver el resultado antes de seguir. */
const ADVANCE_S = 6;

const storageKey = (profileId: number | null, scoreId: string) => `data:leccion-auto:${profileId ?? 'sin-perfil'}:${scoreId}`;

function loadSaved(key: string, lesson: AutoLesson, tempo: number): Saved {
  const signature = lessonSignature(lesson);
  const total = lesson.steps.length;
  const empty: Saved = { signature, index: 0, results: {} };
  try {
    const saved = JSON.parse(readStored(key) ?? 'null') as Saved | null;
    if (!saved) return empty;
    if (saved.signature !== signature) {
      // Los pasos cambiaron: se conserva lo que sigue siendo lo mismo y se retoma en lo primero que falte
      const results = carryResults(lesson, tempo, saved.signature ?? '', saved.results ?? {});
      const missing = lesson.steps.findIndex((_, i) => !(i in results));
      return { signature, index: missing < 0 ? total - 1 : missing, results };
    }
    const index = Math.min(Math.max(0, saved.index), total - 1);
    const rung = Math.min(Math.max(0, saved.rung ?? 0), Math.max(0, lesson.steps[index].ladder.length - 1));
    return { signature, index, results: saved.results ?? {}, rung };
  } catch {
    return empty;
  }
}

/** `/partituras/:id/leccion` o `/partituras/mias/:id/leccion`. */
export function AutoLessonScreen({ imported = false }: { imported?: boolean }) {
  const { id = '' } = useParams();
  const { entry } = useScoreEntry(id, imported);
  const profileId = useProgressStore((state) => state.profileId);
  const level = useBitLevel();
  const back = imported ? `/partituras/mias/${id}` : `/partituras/${id}`;
  const [lesson, setLesson] = useState<AutoLesson | null | undefined>(undefined);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState<StepResult | null>(null);
  const key = entry ? storageKey(profileId, entry.id) : null;
  // La escalera del paso abierto, y lo que sigue según el último intento (null mientras no hay resultado)
  const [ladder, setLadder] = useState<LadderState>(BOTTOM);
  const [move, setMove] = useState<LadderMove | null>(null);
  const autoAdvance = useSettingsStore((state) => state.autoAdvance);
  /**
   * Arma de nuevo la práctica al cambiar de paso o de velocidad; `auto`: en los pasos con metrónomo, el conteo empieza sin
   * pedir otro clic. Con el avance automático apagado, al llegar a un paso se espera a Empezar.
   */
  const [visit, setVisit] = useState({ id: 0, auto: autoAdvance });
  /** Sube con cada resultado que permite seguir solo. */
  const [solved, setSolved] = useState(0);

  useEffect(() => {
    setLesson(entry === null ? null : undefined);
    setSaved(null);
    setPlaying(false);
    setFinished(null);
    if (!entry || key === null) return;
    let cancelled = false;
    const xml =
      entry.xml !== undefined
        ? Promise.resolve(entry.xml)
        : fetchContent(scoreUrl(entry)).then((response) => {
            if (!response.ok) throw new Error(`No se pudo leer la partitura (${response.status})`);
            return response.text();
          });
    xml
      .then((text) => {
        if (cancelled) return;
        const built = buildAutoLesson(parseScore(text), entry.tempo);
        if (built.steps.length === 0) return setLesson(null);
        setLesson(built);
        const restored = loadSaved(key, built, entry.tempo);
        setSaved(restored);
        setLadder({ rung: restored.rung ?? 0, fails: 0 });
      })
      .catch(() => !cancelled && setLesson(null));
    return () => {
      cancelled = true;
    };
  }, [entry, key]);

  useEffect(() => {
    if (saved && key !== null) writeStored(key, JSON.stringify(saved));
  }, [saved, key]);

  const goTo = (next: number) => {
    setSaved((current) => current && { ...current, index: next, rung: 0 });
    openRung(BOTTOM, autoAdvance);
  };
  const openRung = (state: LadderState, auto: boolean) => {
    setLadder(state);
    setMove(null);
    setSolved(0);
    setVisit((current) => ({ id: current.id + 1, auto }));
  };
  const climbTo = (state: LadderState) => {
    setSaved((current) => current && { ...current, rung: state.rung });
    openRung(state, true);
  };
  const total = lesson?.steps.length ?? 0;
  const advance = () => {
    if (!saved) return;
    if (move && move.move !== 'done') climbTo(move.state);
    else if (saved.index < total - 1) goTo(saved.index + 1);
    else finish();
  };
  const finish = () => {
    if (!saved) return;
    const results = Object.values(saved.results);
    setSolved(0);
    setFinished({
      stars: lessonStars(results.map((result) => result.stars)),
      precision: results.length ? results.reduce((sum, result) => sum + result.precision, 0) / results.length : 0,
    });
  };
  const countdown = useAutoAdvance(autoAdvance && playing && !finished ? solved : 0, ADVANCE_S, advance);
  // Solo mientras se ve el resultado: antes, la tecla más aguda puede ser una nota de la pieza
  usePianoControl(countdown.left !== null, { onHighest: advance });

  if (entry === null) return <Notice title="No encontramos esa partitura." back={{ to: '/partituras', label: 'Volver a Canciones' }} />;
  if (entry === undefined || lesson === undefined || (lesson && !saved)) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  if (lesson === null || !saved) {
    return <Notice title="Esta partitura no tiene notas que practicar." back={{ to: back, label: 'Volver a la partitura' }} />;
  }

  const { steps, sections } = lesson;
  const index = saved.index;
  const step = steps[index];
  const done = index in saved.results;
  const last = index === steps.length - 1;
  const doneCount = Object.keys(saved.results).length;
  // Sin escalera (nota por nota) hay una sola velocidad, la de la partitura
  const speeds = step.ladder.length > 0 ? step.ladder : [entry.tempo];
  const bpm = speeds[Math.min(ladder.rung, speeds.length - 1)];
  const bpmText = (rung: number) => `${Math.round(speeds[rung])} BPM`;

  const onResult = (outcome: PracticeOutcome) => {
    const next = climb(ladder, speeds.length, outcome.passed);
    setMove(next);
    setLadder(next.move === 'again' ? next.state : ladder);
    // Si no tocó ninguna nota bien, quizá se levantó: no se sigue solo
    if (outcome.passed || (step.mode === 'tiempo' && outcome.precision > 0)) setSolved((count) => count + 1);
    if (next.move !== 'done') return;
    setSaved((current) => {
      if (!current) return current;
      const before = current.results[index];
      // Se guarda el mejor intento del paso
      if (before && before.precision >= outcome.precision) return current;
      return { ...current, results: { ...current.results, [index]: { stars: outcome.stars, precision: outcome.precision } } };
    });
  };

  // Qué sigue después del resultado, para la cuenta atrás y el botón
  const nextText =
    move?.move === 'up'
      ? { action: `Sube a ${bpmText(move.state.rung)}`, button: `Subir a ${bpmText(move.state.rung)} ▶` }
      : move?.move === 'down'
        ? { action: `Bajamos a ${bpmText(move.state.rung)}`, button: `Bajar a ${bpmText(move.state.rung)} ▶` }
        : move?.move === 'again'
          ? { action: 'Otra vez', button: null }
          : { action: 'Sigue', button: null };

  const restart = () => {
    setSaved({ ...saved, index: 0, results: {}, rung: 0 });
    openRung(BOTTOM, false);
    setFinished(null);
    setPlaying(true);
  };

  const backLink = (
    <Link to={back} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
      ← {entry.titulo}
    </Link>
  );

  if (finished) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <section className="tarjeta w-full max-w-xl text-center">
          <div className="tarjeta-cuerpo space-y-5 p-8">
            <Bit3D level={level} intro={resultIntro(finished.stars, finished.precision)} className="mx-auto -my-4 size-56" />
            <p className="etiqueta">Aprender paso a paso: completado</p>
            <h1 className="texto-neon font-titulo text-3xl font-bold">¡Ya tocas {entry.titulo}!</h1>
            <Stars count={finished.stars} />
            <p className="text-texto-2">
              Superaste {doneCount} de {steps.length} pasos. Sigue practicándola a tiempo para que te salga cada vez mejor.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink to={back}>Volver a la partitura</ButtonLink>
              <Button variant="secondary" onClick={restart}>
                Repetir la lección
              </Button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (!playing) {
    const twoHands = steps.some((item) => item.kind === 'mano');
    const fullLadder = speedLadder(entry.tempo);
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {backLink}
          <h1 className="font-titulo text-2xl font-bold">
            <span className="texto-neon">Aprender paso a paso</span> · {entry.titulo}
          </h1>
        </header>
        <section className="tarjeta min-h-0 flex-1">
          <div className="tarjeta-cuerpo overflow-y-auto">
            <div className="mx-auto max-w-2xl animate-entrar space-y-5 px-6 py-8">
              <p className="text-lg">
                Vamos a aprender esta pieza por partes. La dividí en <strong>{sections.length === 1 ? 'un tramo' : `${sections.length} tramos`}</strong>.
              </p>
              <ol className="space-y-2 text-texto-2">
                <li>
                  1. {twoHands
                    ? 'Cada tramo lo tocas con una mano y luego con la otra: primero nota por nota y después despacio con el metrónomo, mientras la app toca la otra mano.'
                    : 'Cada tramo lo tocas primero nota por nota, sin prisa.'}
                </li>
                <li>
                  2. {twoHands ? 'Después juntas las dos manos: nota por nota y luego con el metrónomo' : 'Después lo tocas con el metrónomo'}, subiendo poco a
                  poco: {fullLadder.map((speed) => Math.round(speed)).join(' → ')} BPM.
                </li>
                <li>3. Al final tocas toda la pieza, primero sin prisa y luego a tiempo.</li>
              </ol>
              <p className="text-texto-2">Cada paso te dice qué precisión necesitas para seguir. Si un paso ya te sale, puedes saltarlo.</p>
              <ul className="flex flex-wrap gap-2 font-datos text-sm">
                {sections.map((section, i) => (
                  <li key={section.from} className="rounded-md border border-linea px-2 py-1">
                    Tramo {i + 1}: {section.from === section.to ? `compás ${section.from}` : `compases ${section.from}–${section.to}`}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setPlaying(true)}>{doneCount > 0 ? `Continuar en el paso ${index + 1} ▶` : 'Empezar ▶'}</Button>
                {doneCount > 0 && (
                  <Button variant="secondary" onClick={restart}>
                    Empezar de nuevo
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {backLink}
          <h1 className="font-titulo text-2xl font-bold">
            <span className="texto-neon">Aprender paso a paso</span> · {entry.titulo}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-1.5 flex-1 gap-1">
            {steps.map((item, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Paso ${i + 1}: ${item.title}`}
                title={`${item.label} · ${item.title}`}
                onClick={() => goTo(i)}
                className={`flex-1 rounded-full transition ${i === index ? 'bg-acento shadow-[0_0_8px_var(--color-acento)]' : i in saved.results ? 'bg-primario' : 'bg-linea'}`}
              />
            ))}
          </div>
          <span className="font-datos text-sm text-texto-2">
            Paso {index + 1} de {steps.length}
          </span>
        </div>
      </header>

      <ScorePractice
        key={`auto-${visit.id}`}
        entry={entry}
        lockedMode={step.mode}
        hands={step.hands}
        span={{ from: step.from, to: step.to }}
        speed={(bpm / entry.tempo) * 100}
        autoStart={visit.auto}
        minimo={step.minimo}
        cancion={false}
        onResult={onResult}
        header={
          <div className="text-sm">
            <p>
              <span className="etiqueta mr-2">{step.label}</span>
              <strong>{step.title}</strong>
              {done && <span className="ml-2 text-ok">✓ Superado</span>}
            </p>
            <p className="text-texto-2">
              {step.detail} Necesitas {step.minimo} %.
            </p>
            {speeds.length > 1 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Velocidades del paso">
                {speeds.map((speed, rung) => {
                  const passed = done || rung < ladder.rung || (rung === ladder.rung && move?.move === 'up');
                  return (
                    <button
                      key={speed}
                      type="button"
                      aria-current={rung === ladder.rung ? 'step' : undefined}
                      onClick={() => {
                        setSaved({ ...saved, rung });
                        // Elegir una velocidad es pedir tocarla: el metrónomo arranca
                        openRung({ rung, fails: 0 }, true);
                      }}
                      className={`rounded-md border px-2.5 py-0.5 font-datos transition hover:border-primario ${
                        rung === ladder.rung ? 'border-acento bg-acento/15 text-acento' : passed ? 'border-ok/50 text-ok' : 'border-linea text-texto-2'
                      }`}
                    >
                      {passed && '✓ '}
                      {Math.round(speed)}
                    </button>
                  );
                })}
                <span className="text-texto-2">BPM</span>
              </div>
            )}
          </div>
        }
      />

      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
          ◀ Anterior
        </Button>
        {autoAdvance && (
          <AdvanceNotice countdown={countdown} action={nextText.action} help="En el piano: la tecla más grave empieza o repite; al ver tu resultado, la más aguda avanza." />
        )}
        <div className="flex gap-3">
          {!done && !last && (
            <Button variant="secondary" onClick={() => goTo(index + 1)}>
              Saltar paso
            </Button>
          )}
          {nextText.button ? (
            <Button onClick={advance}>{nextText.button}</Button>
          ) : last ? (
            <Button onClick={finish} disabled={!done}>
              Terminar lección ✓
            </Button>
          ) : (
            <Button onClick={() => goTo(index + 1)} disabled={!done}>
              Siguiente ▶
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
