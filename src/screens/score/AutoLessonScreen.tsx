// Lección automática de cualquier partitura (docs/modulos/03-practica.md, "Lección automática"):
// los niveles y pasos los arma src/practice/autoLesson.ts. Se entra por el mapa de niveles (LevelMap) y cada paso se toca con
// ScorePractice, o con MoveDrill si es un cambio de posición. Los pasos con metrónomo suben una
// escalera de velocidades: al lograr una pasa sola a la siguiente y, tras dos intentos fallidos, baja una.
import { useEffect, useState } from 'react';
import { fetchContent } from '../../fetchContent';
import { Link, useParams, useSearchParams } from 'react-router';
import { buildAutoLesson, carryIndex, carryResults, climb, entryFor, lessonSignature, locateStep, speedLadder, type AutoLesson, type LadderMove, type LadderState } from '../../practice/autoLesson';
import { memoryParts } from '../../practice/review';
import { lessonNumber } from '../../lessons/content';
import { useProgressStore } from '../../progress/progress';
import { lessonStars, localDay } from '../../progress/rules';
import { scoreUrl } from '../../score/library';
import { parseScore } from '../../score/timeline';
import { useSettingsStore } from '../../state/settingsStore';
import { autoLessonKey } from '../../progress/autoLessonStore';
import { clearReview, dueIn, recordReview } from '../../progress/reviewStore';
import { useRememberSong } from '../../progress/activeSongLists';
import { readStored, writeStored } from '../../state/storage';
import { AdvanceNotice, useAutoAdvance } from '../../ui/AutoAdvance';
import { Bit3D } from '../../ui/Bit3D';
import { Button, ButtonLink } from '../../ui/Button';
import { FullscreenButton } from '../../ui/FullscreenButton';
import { Notice } from '../../ui/Notice';
import { useBitLevel } from '../../ui/useBitLevel';
import { usePianoControl } from '../../ui/usePianoControl';
import { LevelMap } from './LevelMap';
import { MoveDrill } from './MoveDrill';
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

function loadSaved(key: string, lesson: AutoLesson, tempo: number): Saved {
  const signature = lessonSignature(lesson);
  const total = lesson.steps.length;
  const empty: Saved = { signature, index: 0, results: {} };
  try {
    const saved = JSON.parse(readStored(key) ?? 'null') as Saved | null;
    if (!saved) return empty;
    if (saved.signature !== signature) {
      // Los pasos cambiaron: se conserva lo que sigue siendo lo mismo y se retoma donde iba
      const results = carryResults(lesson, tempo, saved.signature ?? '', saved.results ?? {});
      const missing = lesson.steps.findIndex((_, i) => !(i in results));
      return { signature, index: carryIndex(lesson, saved.signature ?? '', saved.index) ?? (missing < 0 ? total - 1 : missing), results };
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
  // Si se abrió desde un paso de una lección (`?volver=u02-l04&paso=12`), se regresa ahí
  const [search] = useSearchParams();
  const from = search.get('volver');
  const fromLesson = from !== null && /^u\w+-l\d+$/.test(from) ? from : null;
  const back = fromLesson ? `/lecciones/${fromLesson}?paso=${Number(search.get('paso')) || 1}` : imported ? `/partituras/mias/${id}` : `/partituras/${id}`;
  const [lesson, setLesson] = useState<AutoLesson | null | undefined>(undefined);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState<StepResult | null>(null);
  const key = entry ? autoLessonKey(profileId, entry.id) : null;
  useRememberSong(entry?.id);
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
    return <Notice title="Esta partitura no tiene notas que practicar." back={{ to: back, label: fromLesson ? 'Volver a la lección' : 'Volver a la partitura' }} />;
  }

  const { steps, levels } = lesson;
  const index = saved.index;
  const place = locateStep(lesson, index);
  const block = levels[place.level].blocks[place.block];
  const stepNumber = block.steps.indexOf(index) + 1;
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
    // Lo que sale de memoria se vuelve a pedir otro día (Repaso del día)
    if (step.memory && profileId !== null) {
      const parts = memoryParts(saved.signature).filter((part) => part.from >= step.from && part.to <= step.to);
      recordReview(profileId, entry.id, parts, true, localDay(Date.now()));
    }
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

  const openMap = () => {
    // Que al volver el paso esté limpio: sin el resultado anterior ni su cuenta para avanzar
    openRung({ rung: ladder.rung, fails: 0 }, autoAdvance);
    setPlaying(false);
  };
  const pick = (next: number) => {
    goTo(next);
    setPlaying(true);
  };

  const restart = () => {
    if (doneCount > 0 && !window.confirm('¿Empezar de nuevo? Se borra tu avance en esta canción.')) return;
    if (profileId !== null) clearReview(profileId, entry.id);
    setSaved({ ...saved, index: 0, results: {}, rung: 0 });
    openRung(BOTTOM, false);
    setFinished(null);
    setPlaying(true);
  };

  const backLink = (
    <Link to={back} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
      ← {fromLesson ? `Lección ${lessonNumber(fromLesson)}` : entry.titulo}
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
              Superaste {doneCount} de {steps.length} pasos. En los próximos días te pediré de memoria lo que ya te sabes, para que no se te olvide.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink to={back}>{fromLesson ? 'Volver a la lección' : 'Volver a la partitura'}</ButtonLink>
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
    const songLevels = levels.length - 1;
    const due = profileId === null || fromLesson ? 0 : dueIn(profileId, entry.id, localDay(Date.now())).length;
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {backLink}
          <h1 className="font-titulo text-2xl font-bold">
            <span className="texto-neon">Aprender paso a paso</span> · {entry.titulo}
          </h1>
          <div className="ml-auto flex flex-wrap gap-3">
            {due > 0 && (
              <ButtonLink variant="secondary" to={`${back}/repaso`}>
                🧠 Repaso del día ({due})
              </ButtonLink>
            )}
            {doneCount > 0 && (
              <Button variant="secondary" onClick={restart}>
                Empezar de nuevo
              </Button>
            )}
            <Button onClick={() => setPlaying(true)}>{doneCount > 0 || index > 0 ? `Continuar: ${step.label}, paso ${stepNumber} ▶` : 'Empezar ▶'}</Button>
          </div>
        </header>
        <section className="tarjeta min-h-0 flex-1">
          <div className="tarjeta-cuerpo flex flex-col gap-3 p-5">
            <div>
              <p>
                La dividí en <strong>{songLevels === 1 ? 'un nivel' : `${songLevels} niveles`}</strong> y, al final, toda la canción. Sigue el orden o entra directo a la parte que quieras.
              </p>
              <details className="mt-1 text-sm text-texto-2">
                <summary className="cursor-pointer text-primario">Cómo se aprende cada parte</summary>
                <ol className="mt-2 list-decimal space-y-1 pl-5">
                  <li>
                    {twoHands
                      ? 'Cada mano por separado: nota por nota, luego sus cambios de posición con pausas y después con el metrónomo.'
                      : 'Nota por nota, sin prisa, y luego los cambios de posición de la mano con pausas.'}
                  </li>
                  <li>
                    {twoHands ? 'Las dos manos juntas: nota por nota y subiendo' : 'Con el metrónomo, subiendo'} poco a poco: {fullLadder.map((speed) => Math.round(speed)).join(' → ')} BPM.
                  </li>
                  <li>Desde la segunda parte, empiezas en el último compás que ya te sabes, para que la mano aprenda a llegar. Ese compás no se califica.</li>
                  <li>De memoria: la miras con calma y, al tocar la primera nota, se nubla. Lo que tocas se va despejando. Si te quedas en blanco, la app te da la nota.</li>
                  <li>Conectada con lo anterior, de corrido. Al cerrar cada nivel tocas la canción desde el principio.</li>
                </ol>
              </details>
            </div>
            <LevelMap lesson={lesson} index={index} isDone={(item) => item in saved.results} onPick={pick} />
          </div>
        </section>
      </div>
    );
  }

  const stepHeader = (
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
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {backLink}
          <h1 className="font-titulo text-2xl font-bold">
            <span className="texto-neon">Aprender paso a paso</span> · {entry.titulo}
          </h1>
          <Button variant="secondary" className="ml-auto px-3! py-1.5!" onClick={openMap}>
            🗺 Niveles
          </Button>
          <FullscreenButton />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-1.5 flex-1 gap-1">
            {block.steps.map((i, position) => (
              <button
                key={i}
                type="button"
                aria-label={`Paso ${position + 1}: ${steps[i].title}`}
                title={`${steps[i].label} · ${steps[i].title}`}
                onClick={() => goTo(i)}
                className={`flex-1 rounded-full transition ${i === index ? 'bg-acento shadow-[0_0_8px_var(--color-acento)]' : i in saved.results ? 'bg-primario' : 'bg-linea'}`}
              />
            ))}
          </div>
          <span className="font-datos text-sm text-texto-2">
            {step.label} · Paso {stepNumber} de {block.steps.length}
          </span>
        </div>
      </header>

      {step.mode === 'cambio' ? (
        <MoveDrill key={`auto-${visit.id}`} moves={step.moves ?? []} minimo={step.minimo} header={stepHeader} onResult={onResult} />
      ) : (
        <ScorePractice
          key={`auto-${visit.id}`}
          entry={entry}
          lockedMode={step.mode}
          memory={step.memory}
          hands={step.hands}
          span={{ from: step.from, to: step.to }}
          entryMeasure={entryFor(lesson, index, (item) => item in saved.results)}
          speed={(bpm / entry.tempo) * 100}
          autoStart={visit.auto}
          minimo={step.minimo}
          cancion={false}
          onResult={onResult}
          header={stepHeader}
        />
      )}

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
