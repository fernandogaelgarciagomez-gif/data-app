// Un componente por tipo de paso (docs/modulos/05-lecciones.md). Los pasos con partitura los arma LessonScreen
// con ScorePractice. Cada paso llama a onComplete cuando el alumno lo resolvió.
import { Suspense, lazy, useEffect, useEffectEvent, useRef, useState } from 'react';
import { startClock, stopClock } from '../../audio/clock';
import { playNote } from '../../audio/output';
import { unlockAudio } from '../../audio/piano';
import { narrate, readingMs, stopNarration } from '../../audio/narration';
import { loadText, type Step } from '../../lessons/content';
import {
  createPruebalo,
  earGoal,
  earRound,
  INTERVALS,
  matchesSpec,
  nextReadingNote,
  parseSpec,
  pruebaloNoteOn,
  readingPool,
  targetsForAll,
  type WrongReason,
} from '../../lessons/notes';
import { midiBus } from '../../midi/bus';
import { KEYBOARD_RANGES, noteName } from '../../music/notes';
import { StaticStaff } from '../../score/LazyStaff';
import { vexKey } from '../../score/liveNotes';
import { useKeysStore } from '../../state/keysStore';
import { useSettingsStore } from '../../state/settingsStore';
import { Bit3D } from '../../ui/Bit3D';
import { bitReact } from '../../ui/bit3d/reactions';
import { Button } from '../../ui/Button';
import { Markdown } from '../../ui/Markdown';
import { useBitLevel } from '../../ui/useBitLevel';
import { usePianoControl } from '../../ui/usePianoControl';

// Las imágenes con pentagrama traen VexFlow: se descargan cuando un paso tiene imagen
const LessonImage = lazy(() => import('../../lessons/images').then((m) => ({ default: m.LessonImage })));

type StepProps<T extends Step['tipo']> = { step: Extract<Step, { tipo: T }>; done: boolean; onComplete: () => void };
/** Los pasos que solo se leen o escuchan avisan aparte cuándo se puede avanzar: al terminar la voz o el tiempo de leer. */
type ReadyProps = { onReady: () => void };

/** Notas con las que se contesta desde el piano: Do central es la primera opción, Re la segunda… */
const ANSWER_KEYS = [60, 62, 64, 65, 67, 69, 71];

/** Contestar sin soltar el piano. Llama a `choose` con el número de la opción. */
function usePianoAnswer(active: boolean, options: number, choose: (index: number) => void): boolean {
  const enabled = useSettingsStore((state) => state.autoAdvance);
  const answer = useEffectEvent(choose);
  useEffect(() => {
    if (!active || !enabled) return;
    return midiBus.on('noteOn', ({ midi }) => {
      const index = ANSWER_KEYS.indexOf(midi);
      if (index >= 0 && index < options) answer(index);
    });
  }, [active, enabled, options]);
  return enabled;
}

/** La tecla que contesta cada opción. */
function AnswerKey({ index }: { index: number }) {
  const naming = useSettingsStore((state) => state.naming);
  return (
    <span className="mr-3 inline-block min-w-11 rounded border border-acento/50 px-1.5 py-0.5 text-center font-datos text-sm text-acento" aria-hidden="true">
      {noteName(ANSWER_KEYS[index], naming)}
    </span>
  );
}

function Done({ text = '¡Eso es!' }: { text?: string }) {
  return <p className="font-titulo text-lg text-ok drop-shadow-[0_0_8px_var(--color-ok)]">✓ {text}</p>;
}

export function ExplanationStep({ step, onComplete, onReady }: StepProps<'explicacion'> & ReadyProps) {
  const narration = useSettingsStore((state) => state.narration);
  const level = useBitLevel();

  // Se narra una vez al llegar al paso: encender o apagar la voz a medio paso no lo repite
  const ready = useEffectEvent(onReady);
  const timer = useRef(0);
  const arrive = useEffectEvent(() => {
    onComplete();
    const arrivedAt = performance.now();
    const afterReading = () => {
      timer.current = window.setTimeout(() => ready(), Math.max(0, readingMs(step.texto) - (performance.now() - arrivedAt)));
    };
    // Si no hubo voz (apagada o sin voces instaladas), se espera lo que toma leerlo
    if (narration) narrate(step.texto, (spoken) => (spoken ? ready() : afterReading()));
    else afterReading();
  });
  useEffect(() => {
    arrive();
    return () => {
      window.clearTimeout(timer.current);
      stopNarration();
    };
  }, [step]);

  // Algunas explicaciones suenan con el metrónomo de fondo
  useEffect(() => {
    if (!step.metronomo) return;
    void startClock({ bpm: step.metronomo, clicksPerBar: 4 });
    return stopClock;
  }, [step.metronomo]);

  // Bit explica a un lado del texto: mueve la boca mientras habla su voz y lo señala
  return (
    <div className="flex gap-6">
      <Bit3D level={level} intro="none" className="-ml-8 -mt-6 hidden size-44 shrink-0 sm:block" title="Bit" />
      {/* Con imagen: a la derecha del texto en pantallas anchas; abajo en las angostas, después del botón Escuchar */}
      <div className={`grid min-w-0 flex-1 items-center gap-5 ${step.imagen ? 'lg:grid-cols-[1fr_1.15fr]' : ''}`}>
        <div className="space-y-5">
          <Markdown text={step.texto} className="text-xl leading-relaxed" />
          <div className="flex flex-wrap items-center gap-3 text-sm text-texto-2">
            <Button variant="secondary" onClick={() => narrate(step.texto, onReady)} data-sonido="no">
              🔊 Escuchar
            </Button>
            {step.metronomo && <span className="font-datos text-acento">Metrónomo a {step.metronomo} BPM</span>}
          </div>
        </div>
        {step.imagen && (
          <Suspense fallback={<div className="min-h-56" />}>
            <LessonImage name={step.imagen} className="[&_svg]:max-h-56" />
          </Suspense>
        )}
      </div>
    </div>
  );
}

const WRONG_TEXT: Record<WrongReason, string> = {
  nota: 'Esa no es. Intenta otra vez.',
  octava: 'Es el nombre correcto, pero en otra octava. Si tu teclado está transpuesto, revisa los botones de octava.',
  suave: 'Esa nota sonó fuerte. Tócala más suave.',
  fuerte: 'Esa nota sonó suave. Tócala más fuerte.',
};

export function PruebaloStep({ step, done, onComplete }: StepProps<'pruebalo'>) {
  const keyboardSize = useSettingsStore((state) => state.keyboardSize);
  const naming = useSettingsStore((state) => state.naming);
  const [state, setState] = useState(createPruebalo);
  const [feedback, setFeedback] = useState<string | null>(null);
  const latest = useRef(state);
  latest.current = state;
  const complete = useEffectEvent(onComplete);
  const keyboard = KEYBOARD_RANGES[keyboardSize];

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const held = Object.keys(useKeysStore.getState().active).map(Number);
        const result = pruebaloNoteOn(step, latest.current, event.midi, event.velocity, held, keyboard);
        if (result.outcome === 'ignored') return;
        latest.current = result.state;
        setState(result.state);
        bitReact(result.outcome === 'wrong' ? 'miss' : 'good');
        if (result.outcome === 'wrong') setFeedback(`${result.reason === 'nota' ? `Esa fue ${noteName(event.midi, naming)}. ` : ''}${WRONG_TEXT[result.reason!]}`);
        else setFeedback(null);
        if (result.outcome === 'done') complete();
      }),
    [step, keyboard, naming],
  );

  const total = step.esperado?.length ?? (step.todas ? targetsForAll(step, keyboard).length : 0);
  const progress = step.esperado ? state.index : step.todas ? state.found.length : 0;

  return (
    <div className="space-y-5">
      <p className="etiqueta">Pruébalo{step.repaso ? ' · repaso' : ''}</p>
      <p className="font-titulo text-2xl">{step.instruccion}</p>
      {step.pentagrama && <StaticStaff staff={step.pentagrama} highlightIndex={step.esperado && !done ? state.index : undefined} />}
      {total > 1 && (
        <div className="flex flex-wrap gap-1.5" aria-label={`${progress} de ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-2 w-6 rounded-full ${i < progress || done ? 'bg-ok shadow-[0_0_8px_var(--color-ok)]' : 'bg-linea'}`} />
          ))}
        </div>
      )}
      <div className="min-h-12" aria-live="polite">
        {done ? <Done /> : feedback && <p className="text-tarde">{feedback}</p>}
        {!done && step.pista && state.errors >= 2 && <p className="mt-1 text-sm text-texto-2">Pista: {step.pista}</p>}
      </div>
    </div>
  );
}

export function QuizStep({ step, done, onComplete }: StepProps<'quiz'>) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(done);

  const answer = (index: number) => {
    if (right) return;
    if (index === step.correcta) {
      setRight(true);
      bitReact('good');
      onComplete();
    } else {
      setWrong((current) => [...current, index]);
      bitReact('miss');
    }
  };

  const fromPiano = usePianoAnswer(!right, step.opciones.length, (index) => !wrong.includes(index) && answer(index));

  return (
    <div className="space-y-5">
      <p className="etiqueta">Pregunta{step.repaso ? ' · repaso' : ''}</p>
      <p className="font-titulo text-2xl">{step.pregunta}</p>
      {step.pentagrama && <StaticStaff staff={step.pentagrama} />}
      <div className="grid gap-2">
        {step.opciones.map((option, i) => {
          const state = right && i === step.correcta ? 'right' : wrong.includes(i) ? 'wrong' : 'idle';
          return (
            <button
              key={option}
              type="button"
              onClick={() => answer(i)}
              disabled={state === 'wrong'}
              className={`rounded-md border px-4 py-3 text-left transition ${
                state === 'right'
                  ? 'border-ok bg-ok/15 text-ok'
                  : state === 'wrong'
                    ? 'border-error/60 bg-error/10 text-texto-2 line-through'
                    : 'border-linea bg-superficie/60 hover:border-primario hover:text-primario'
              }`}
            >
              {fromPiano && <AnswerKey index={i} />}
              {option}
            </button>
          );
        })}
      </div>
      <div className="min-h-8" aria-live="polite">
        {right ? <Done text="¡Correcto!" /> : wrong.length > 0 && <p className="text-tarde">Casi. Intenta otra vez.</p>}
        {fromPiano && !right && wrong.length === 0 && <p className="text-sm text-texto-2">Contesta con el ratón o con esa tecla del piano.</p>}
      </div>
    </div>
  );
}

export function ReadingStep({ step, done, onComplete }: StepProps<'lectura'>) {
  const naming = useSettingsStore((state) => state.naming);
  const pool = readingPool(step.rango);
  const [target, setTarget] = useState(() => nextReadingNote(pool, null));
  const [streak, setStreak] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const latest = useRef({ target, streak });
  latest.current = { target, streak };
  const complete = useEffectEvent(onComplete);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const { target: current, streak: count } = latest.current;
        if (count >= step.aciertos) return;
        // Sin clave se juega "encuentra la nota": vale cualquier octava.
        const spec = parseSpec(step.clave === 'ninguna' ? noteName(current, 'abc', false) : `${noteName(current, 'abc')}`);
        if (matchesSpec(spec, event.midi)) {
          const next = count + 1;
          setStreak(next);
          setMiss(null);
          bitReact('good');
          if (next >= step.aciertos) complete();
          else setTarget(nextReadingNote(readingPool(step.rango), current));
        } else {
          setStreak(0);
          setMiss(event.midi);
          bitReact('miss');
        }
      }),
    [step],
  );

  const [letterKey] = vexKey(target).split('/');
  return (
    <div className="space-y-5">
      <p className="etiqueta">{step.titulo ?? 'Lectura'}{step.repaso ? ' · repaso' : ''}</p>
      <p className="text-texto-2">
        {step.clave === 'ninguna' ? 'Toca la nota que dice Bit, en cualquier octava.' : 'Toca la nota del pentagrama.'} Necesitas {step.aciertos} aciertos
        seguidos.
      </p>
      {step.clave === 'ninguna' ? (
        <p className="texto-neon text-center font-titulo text-7xl font-bold">{noteName(target, naming, false)}</p>
      ) : (
        <StaticStaff staff={{ clave: step.clave, notas: [`${letterKey.toUpperCase()}${vexKey(target).split('/')[1]}/w`] }} />
      )}
      <div className="flex items-center gap-4">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-linea">
          <div className="h-full bg-gradient-to-r from-primario to-ok transition-all" style={{ width: `${(Math.min(streak, step.aciertos) / step.aciertos) * 100}%` }} />
        </div>
        <span className="font-datos text-sm">
          {Math.min(streak, step.aciertos)} / {step.aciertos}
        </span>
      </div>
      <div className="min-h-8" aria-live="polite">
        {done || streak >= step.aciertos ? (
          <Done text="¡Lo leíste todo!" />
        ) : (
          miss !== null && (
            <p className="text-tarde">
              Esa fue {noteName(miss, naming)}. Empieza la cuenta otra vez, sin prisa.
            </p>
          )
        )}
      </div>
    </div>
  );
}

export function CapsuleStep({ step, onComplete, onReady }: StepProps<'capsula'> & ReadyProps) {
  const [text, setText] = useState<string | null>(null);
  const complete = useEffectEvent(onComplete);
  useEffect(() => {
    complete();
    loadText(step.markdown).then(setText, () => setText('No se pudo cargar la cápsula.'));
  }, [step]);
  const ready = useEffectEvent(onReady);
  useEffect(() => {
    if (text === null) return;
    const timer = window.setTimeout(() => ready(), readingMs(text));
    return () => window.clearTimeout(timer);
  }, [text]);
  return (
    <div className="space-y-4">
      <p className="etiqueta">Cápsula de cultura</p>
      {text ? <Markdown text={text} className="leading-relaxed" /> : <p className="font-datos text-sm text-texto-2">Cargando…</p>}
    </div>
  );
}

const NOTE_MS = 650;

/** Toca las dos notas del intervalo, una después de otra. */
function playInterval(root: number, top: number): void {
  void unlockAudio().then(() => {
    playNote(root, 85, true);
    window.setTimeout(() => playNote(root, 0, false), NOTE_MS);
    window.setTimeout(() => playNote(top, 85, true), NOTE_MS + 100);
    window.setTimeout(() => playNote(top, 0, false), NOTE_MS * 2 + 100);
  });
}

/** Entrenamiento de oído: la app toca un intervalo y el alumno elige cuál fue. */
export function EarStep({ step, done, onComplete }: StepProps<'oido'>) {
  const goal = earGoal(step.rondas, step.aciertos);
  const [round, setRound] = useState(() => earRound(step.opciones));
  const [count, setCount] = useState(0);
  const [hits, setHits] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const finished = count >= step.rondas;
  const passed = hits >= goal;

  const choose = (code: string) => {
    if (answer || finished) return;
    setAnswer(code);
    const nextHits = hits + (code === round.code ? 1 : 0);
    bitReact(code === round.code ? 'good' : 'miss');
    setHits(nextHits);
    window.setTimeout(() => {
      const nextCount = count + 1;
      setCount(nextCount);
      setAnswer(null);
      if (nextCount >= step.rondas) {
        if (nextHits >= goal) onComplete();
        return;
      }
      const next = earRound(step.opciones);
      setRound(next);
      playInterval(next.root, next.top);
    }, 1100);
  };

  const restart = () => {
    const first = earRound(step.opciones);
    setRound(first);
    setCount(0);
    setHits(0);
    setAnswer(null);
    playInterval(first.root, first.top);
  };

  const listen = () => playInterval(round.root, round.top);
  const fromPiano = usePianoAnswer(!finished, step.opciones.length, (index) => choose(step.opciones[index]));
  usePianoControl(fromPiano && !answer && !(finished && passed), { onLowest: finished ? restart : listen });

  return (
    <div className="space-y-5">
      <p className="etiqueta">{step.titulo ?? 'Entrenamiento de oído'}{step.repaso ? ' · repaso' : ''}</p>
      <p className="text-texto-2">
        Escucha dos notas y elige la distancia entre ellas. Necesitas {goal} de {step.rondas}.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={listen} disabled={finished} data-sonido="no">
          🔊 {count === 0 && !answer ? 'Escuchar' : 'Otra vez'}
        </Button>
        <span className="font-datos text-sm">
          Ronda {Math.min(count + 1, step.rondas)} de {step.rondas} · aciertos {hits}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {step.opciones.map((code, i) => {
          const state = answer === null ? 'idle' : code === round.code ? 'right' : code === answer ? 'wrong' : 'idle';
          return (
            <button
              key={code}
              type="button"
              disabled={finished}
              onClick={() => choose(code)}
              className={`rounded-md border px-4 py-3 text-left transition disabled:opacity-50 ${
                state === 'right'
                  ? 'border-ok bg-ok/15 text-ok'
                  : state === 'wrong'
                    ? 'border-error/60 bg-error/10 text-error'
                    : 'border-linea bg-superficie/60 hover:border-primario hover:text-primario'
              }`}
            >
              {fromPiano && <AnswerKey index={i} />}
              {INTERVALS[code]?.name ?? code}
            </button>
          );
        })}
      </div>
      <div className="min-h-8" aria-live="polite">
        {done || (finished && passed) ? (
          <Done text={`¡Oído fino! ${hits} de ${step.rondas}.`} />
        ) : finished ? (
          <p className="text-tarde">
            {hits} de {step.rondas}. Casi. Vamos otra vez, sin prisa.{' '}
            <button type="button" className="text-primario hover:underline" onClick={restart}>
              Repetir
            </button>
          </p>
        ) : (
          answer && (answer === round.code ? <p className="text-ok">¡Bien!</p> : <p className="text-tarde">Era una {INTERVALS[round.code]?.name}.</p>)
        )}
      </div>
    </div>
  );
}
