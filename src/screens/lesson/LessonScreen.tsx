import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { FitBox } from '../../ui/FitBox';
import { FullscreenButton } from '../../ui/FullscreenButton';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { stopNarration } from '../../audio/narration';
import { lessonNumber, loadLesson, loadUnits, type Lesson, type Step, type Unit } from '../../lessons/content';
import type { Hands } from '../../practice/session';
import { pendingStep, readLessonDraft, writeLessonDraft } from '../../progress/lessonDraft';
import { completeLesson, toastError, useProgressStore } from '../../progress/progress';
import { BIT_UPGRADES, completedUnits, isLessonOpen, lessonAfter, lessonGrade } from '../../progress/rules';
import { loadLibrary, type ScoreEntry } from '../../score/library';
import { useSettingsStore } from '../../state/settingsStore';
import { AdvanceNotice, useAutoAdvance } from '../../ui/AutoAdvance';
import { Bit3D } from '../../ui/Bit3D';
import { Button } from '../../ui/Button';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { MiniBit } from '../../ui/MiniBit';
import { Notice } from '../../ui/Notice';
import { usePianoControl } from '../../ui/usePianoControl';
import { whenIdle } from '../../ui/whenIdle';
import { preloadStaff } from '../../score/LazyStaff';
import { resultIntro, Stars } from '../score/ResultsPanel';
import { CapsuleStep, EarStep, ExplanationStep, PruebaloStep, QuizStep, ReadingStep } from './Steps';

const HANDS: Record<string, Hands> = { der: 'right', izq: 'left', ambas: 'both' };

// El visor de partituras pesa 1.4 MB: se descarga mientras el alumno lee los primeros pasos
const loadPractice = () => import('../score/ScorePractice');
const ScorePractice = lazy(() => loadPractice().then((m) => ({ default: m.ScorePractice })));

const isScoreStep = (step: Step): step is Extract<Step, { tipo: 'ejercicio' | 'cancion' | 'ritmo' }> =>
  step.tipo === 'ejercicio' || step.tipo === 'cancion' || step.tipo === 'ritmo';

/** Segundos antes de seguir solo: tras un ejercicio da tiempo de ver el resultado, y con metrónomo de fondo, de sentirlo. */
const ADVANCE_S = 3;
const ADVANCE_RESULT_S = 6;
const ADVANCE_METRONOME_S = 10;

type StepResult = { stars?: number; precision?: number };

type Finished = { stars: number; precision: number; upgrade?: string; unit?: number; levelBefore: number; levelAfter: number };

/** Bit al terminar la lección. Si completaste una unidad, estrena su mejora a media vuelta. */
function FinishedBit({ finished }: { finished: Finished }) {
  const [level, setLevel] = useState(finished.levelBefore);
  useEffect(() => {
    if (finished.levelAfter === finished.levelBefore) return;
    const timer = window.setTimeout(() => setLevel(finished.levelAfter), 500);
    return () => window.clearTimeout(timer);
  }, [finished]);
  return <Bit3D level={level} intro={finished.upgrade ? 'upgrade' : resultIntro(finished.stars, finished.precision)} className="mx-auto -my-4 size-56" />;
}

export function LessonScreen() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined);
  const [units, setUnits] = useState<Unit[]>([]);
  const [library, setLibrary] = useState<ScoreEntry[]>([]);
  const [index, setIndex] = useState(0);
  /** Cambia cada vez que se abre un paso, también al repetir el mismo: lo arma de nuevo. */
  const [visit, setVisit] = useState(0);
  /** Cuántas veces se resolvió el paso en esta visita; con 0 no se avanza solo (por ejemplo, al regresar a uno ya hecho). */
  const [solved, setSolved] = useState(0);
  const [results, setResults] = useState<Record<number, StepResult>>({});
  const [finished, setFinished] = useState<Finished | null>(null);
  const progress = useProgressStore();
  const narration = useSettingsStore((state) => state.narration);
  const setNarration = useSettingsStore((state) => state.setNarration);

  useEffect(() => {
    setLesson(undefined);
    setIndex(0);
    setVisit((count) => count + 1);
    setSolved(0);
    setResults({});
    setFinished(null);
    loadLesson(id).then(setLesson, () => setLesson(null));
    loadUnits().then(setUnits, () => setUnits([]));
    loadLibrary().then(setLibrary, () => setLibrary([]));
  }, [id]);

  // Una lección a medias se abre en el primer paso sin hacer
  const { profileId } = progress;
  const draftKey = lesson && progress.ready && profileId !== null ? `${profileId}:${lesson.id}` : null;
  const [openDraft, setOpenDraft] = useState<string | null>(null);
  const [resumed, setResumed] = useState(false);
  // De regreso de Aprender paso a paso: `?paso=` abre el paso de donde salió
  const [search, setSearch] = useSearchParams();
  useEffect(() => {
    if (!lesson || draftKey === null || profileId === null) return;
    const saved = readLessonDraft(profileId, lesson);
    setResults(saved ?? {});
    const pending = saved ? pendingStep(lesson, saved) : 0;
    const asked = Number(search.get('paso')) - 1;
    setIndex(Number.isInteger(asked) && asked >= 0 && asked < pending ? asked : pending);
    if (search.has('paso')) setSearch({}, { replace: true });
    setVisit((count) => count + 1);
    setSolved(0);
    setResumed(saved !== null);
    setOpenDraft(draftKey);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `paso` solo se lee al abrir la lección
  }, [lesson, draftKey, profileId]);
  useEffect(() => {
    if (!lesson || profileId === null || draftKey === null || openDraft !== draftKey) return;
    writeLessonDraft(profileId, lesson, finished ? {} : results);
  }, [lesson, profileId, draftKey, openDraft, results, finished]);
  const startOver = () => {
    goTo(0);
    setResults({});
    setFinished(null);
    setResumed(false);
  };

  // Lo que usan los pasos siguientes, en cuanto el navegador se desocupa: así al llegar ya está
  useEffect(() => {
    if (!lesson) return;
    return whenIdle(() => {
      preloadStaff();
      if (lesson.pasos.some(isScoreStep)) loadPractice().catch(() => {});
    });
  }, [lesson]);

  useEffect(() => stopNarration, []);

  const completed = useMemo(
    () => new Set(Object.values(progress.lessons).filter((item) => item.completada).map((item) => item.leccionId)),
    [progress.lessons],
  );

  // Todo lo del avance va antes de los `return`: son hooks
  const step = lesson?.pasos[index];
  const done = index in results;
  const last = lesson ? index === lesson.pasos.length - 1 : false;
  const nextId = lesson ? lessonAfter(lesson.id, units) : null;
  const autoAdvance = useSettingsStore((state) => state.autoAdvance);
  const goTo = (next: number) => {
    setIndex(next);
    setVisit((count) => count + 1);
    setSolved(0);
  };
  // Mientras se guarda, otra tecla o clic no vuelve a contar la lección
  const finishing = useRef(false);
  async function finish() {
    if (!lesson || finishing.current) return;
    finishing.current = true;
    const { stars, precision } = lessonGrade(lesson.pasos, results);
    const unitsBefore = completedUnits(units, completed);
    // Si no se pudo guardar, el alumno ve su resultado de todos modos y un aviso de que no quedó guardado
    await completeLesson(lesson.id, stars, precision).catch(toastError('No se pudo guardar tu avance de esta lección.'));
    const unitsAfter = completedUnits(units, new Set([...completed, lesson.id]));
    const newUnit = unitsAfter.find((unit) => !unitsBefore.includes(unit));
    setFinished({
      stars,
      precision,
      upgrade: newUnit ? BIT_UPGRADES[newUnit - 1] : undefined,
      unit: newUnit,
      levelBefore: unitsBefore.length,
      levelAfter: unitsAfter.length,
    });
    finishing.current = false;
  }
  const advance = () => {
    if (!done || finished) return;
    if (last) void finish();
    else goTo(index + 1);
  };
  const readOnly = step?.tipo === 'explicacion' || step?.tipo === 'capsula';
  const seconds = step && isScoreStep(step) ? ADVANCE_RESULT_S : step?.tipo === 'explicacion' && step.metronomo ? ADVANCE_METRONOME_S : ADVANCE_S;
  const countdown = useAutoAdvance(autoAdvance && !finished ? solved : 0, seconds, advance);
  // Con una partitura en pantalla, la tecla aguda solo avanza mientras se ve el resultado: antes puede ser una nota
  const canSkip = finished ? nextId !== null : done && (!step || !isScoreStep(step) || countdown.left !== null);
  usePianoControl(autoAdvance && canSkip, {
    onHighest: () => (finished ? navigate(`/lecciones/${nextId}`) : advance()),
    onLowest: () => !finished && readOnly && goTo(index),
  });

  if (lesson === undefined || !progress.ready || units.length === 0 || (lesson && openDraft !== draftKey)) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  if (lesson === null) {
    return (
      <Notice title="No encontramos esa lección." back={{ to: '/lecciones', label: 'Volver a las lecciones' }} />
    );
  }
  if (!isLessonOpen(lesson.id, units, completed)) {
    return (
      <Notice
        icon="🔒"
        title="Esta lección todavía tiene candado."
        text="Termina la lección anterior para abrirla."
        back={{ to: '/lecciones', label: 'Volver a las lecciones' }}
      />
    );
  }

  if (!step) return null;

  const markSolved = () => setSolved((count) => count + 1);
  const markDone = (result: StepResult = {}) => {
    setResults((current) => (index in current && !result.stars ? current : { ...current, [index]: result }));
  };
  const solve = (result?: StepResult) => {
    markDone(result);
    markSolved();
  };

  const optional = 'opcional' in step && step.opcional === true;

  const header = (
    <header className="space-y-2 acostado:space-y-1">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <Link to="/lecciones" className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
          ← Lecciones
        </Link>
        <h1 className="font-titulo text-2xl font-bold celular:text-lg">
          <span className="texto-neon">Lección {lessonNumber(lesson.id)}</span> · {lesson.titulo}
        </h1>
        <button
          type="button"
          onClick={() => {
            if (narration) stopNarration();
            setNarration(!narration);
          }}
          className="ml-auto font-datos text-sm text-texto-2 hover:text-primario"
          aria-pressed={narration}
        >
          {narration ? '🔊 Voz de Bit' : '🔇 Voz apagada'}
        </button>
        <span className="self-center">
          <FullscreenButton />
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex h-1.5 flex-1 gap-1">
          {lesson.pasos.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Paso ${i + 1}`}
              disabled={!(i in results) && i !== index}
              onClick={() => goTo(i)}
              className={`flex-1 rounded-full transition ${i === index ? 'bg-acento shadow-[0_0_8px_var(--color-acento)]' : i in results ? 'bg-primario' : 'bg-linea'}`}
            />
          ))}
        </div>
        <span className="font-datos text-sm text-texto-2">
          Paso {index + 1} de {lesson.pasos.length}
        </span>
        {resumed && (
          <button type="button" onClick={startOver} className="font-datos text-sm text-texto-2 hover:text-primario" aria-label="Desde el principio" title="Sigues donde te quedaste. Empezar desde el principio">
            ↺<span className="celular:hidden"> Desde el principio</span>
          </button>
        )}
      </div>
    </header>
  );

  if (finished) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <section className="tarjeta w-full max-w-xl text-center">
          <div className="tarjeta-cuerpo space-y-5 p-8">
            <FinishedBit finished={finished} />
            <p className="etiqueta">Lección {lessonNumber(lesson.id)} completada</p>
            <h1 className="texto-neon font-titulo text-3xl font-bold">¡Terminaste {lesson.titulo}!</h1>
            <Stars count={finished.stars} />
            {finished.upgrade && (
              <p className="animate-entrar text-acento [animation-delay:1.2s] [animation-fill-mode:both]">
                ¡Completaste la Unidad {finished.unit}! Bit estrenó una mejora: <strong>{finished.upgrade}</strong>.
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-3">
              {nextId && <Button onClick={() => navigate(`/lecciones/${nextId}`)}>Siguiente lección: {lessonNumber(nextId)} →</Button>}
              <Button
                variant="secondary"
                onClick={startOver}
              >
                Repetir
              </Button>
              <Button variant="secondary" onClick={() => navigate('/lecciones')}>
                Volver a las lecciones
              </Button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const footer = (
    <div className="flex items-center justify-between gap-3">
      <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
        ◀ Anterior
      </Button>
      {autoAdvance && <AdvanceNotice countdown={countdown} help={done ? (readOnly ? 'En el piano: la tecla más grave repite y la más aguda avanza.' : 'En el piano: la tecla más aguda avanza.') : ''} />}
      <div className="flex gap-3 celular:gap-2">
      {optional && !done && (
        <Button
          variant="secondary"
          onClick={() => {
            markDone();
            goTo(index + 1);
          }}
        >
          Saltar paso
        </Button>
      )}
      {last ? (
        <Button onClick={advance} disabled={!done}>
          Terminar lección ✓
        </Button>
      ) : (
        <Button onClick={advance} disabled={!done}>
          Siguiente ▶
        </Button>
      )}
      </div>
    </div>
  );

  if (isScoreStep(step)) {
    const entry = library.find((item) => item.archivo === step.partitura);
    const samePiece = lesson.pasos.filter((item) => 'partitura' in item && item.partitura === step.partitura);
    const isSong = samePiece.some((item) => item.tipo === 'cancion');
    // Una pieza a dos manos que en este paso se toca con una sola
    const oneHand = step.tipo !== 'ritmo' && step.manos !== 'ambas' && samePiece.some((item) => 'manos' in item && item.manos === 'ambas') ? step.manos : undefined;
    const detail = oneHand ? `solo la mano ${oneHand === 'der' ? 'derecha' : 'izquierda'} · ` : optional ? `despacio, a ${step.tempo} BPM · ` : '';
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 celular:gap-2">
        {header}
        {entry ? (
          <Suspense fallback={<p className="flex-1 font-datos text-sm text-texto-2">Cargando partitura…</p>}>
          <ScorePractice
            key={`${lesson.id}-${visit}`}
            entry={entry}
            tempo={step.tempo}
            lockedMode={step.tipo === 'ritmo' ? 'tiempo' : step.modo}
            hands={step.tipo === 'ritmo' ? 'both' : HANDS[step.manos ?? 'ambas']}
            minimo={step.minimo ?? 80}
            leccionId={lesson.id}
            cancion={step.tipo === 'cancion'}
            lessonHelp={{ isSong, stepByStep: step.tipo === 'ritmo' ? undefined : `/partituras/${entry.id}/leccion?volver=${lesson.id}&paso=${index + 1}` }}
            onResult={(outcome) => outcome.passed && solve({ stars: outcome.stars, precision: outcome.precision })}
            header={
              <p className="text-sm text-texto-2">
                <span className="etiqueta mr-2">{step.tipo === 'cancion' ? 'Canción' : step.tipo === 'ritmo' ? 'Ritmo' : 'Ejercicio'}</span>
                {entry.titulo} · {detail}necesitas {step.minimo ?? 80} %{done && results[index].stars !== undefined && <span className="ml-2 text-ok">✓ Superado</span>}
              </p>
            }
          />
          </Suspense>
        ) : (
          <p className="text-error">Falta la partitura {step.partitura}.</p>
        )}
        {footer}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 celular:gap-2">
      {header}
      <section className="tarjeta min-h-0 flex-1">
        <div className="tarjeta-cuerpo flex h-full flex-col">
          {/* En las explicaciones ya está Bit grande junto al texto */}
          {step.tipo !== 'explicacion' && <MiniBit size="size-20" className="absolute right-6 top-3 z-10" />}
          {/* El paso se achica un poco para caber; si ni así cabe, se desplaza dentro de la tarjeta, nunca la página */}
          <FitBox>
          <div key={visit} className={`mx-auto animate-entrar px-6 py-5 ${step.tipo === 'explicacion' && step.imagen ? 'max-w-5xl' : 'max-w-3xl'}`}>
            {step.tipo === 'explicacion' && <ExplanationStep step={step} done={done} onComplete={markDone} onReady={markSolved} />}
            {step.tipo === 'pruebalo' && <PruebaloStep step={step} done={done} onComplete={solve} />}
            {step.tipo === 'quiz' && <QuizStep step={step} done={done} onComplete={solve} />}
            {step.tipo === 'lectura' && <ReadingStep step={step} done={done} onComplete={solve} />}
            {step.tipo === 'capsula' && <CapsuleStep step={step} done={done} onComplete={markDone} onReady={markSolved} />}
            {step.tipo === 'oido' && <EarStep step={step} done={done} onComplete={solve} />}
          </div>
          </FitBox>
        </div>
      </section>
      <LiveKeyboard compact />
      {footer}
    </div>
  );
}
