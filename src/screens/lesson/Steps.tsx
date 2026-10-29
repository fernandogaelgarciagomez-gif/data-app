// Un componente por tipo de paso (docs/modulos/05-lecciones.md). Los pasos con partitura los arma LessonScreen
// con ScorePractice. Cada paso llama a onComplete cuando el alumno lo resolvió.
import { useEffect, useRef, useState } from 'react';
import { startClock, stopClock } from '../../audio/clock';
import { narrate, stopNarration } from '../../audio/narration';
import { loadText, type Step } from '../../lessons/content';
import {
  createPruebalo,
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
import { StaticStaff } from '../../score/StaticStaff';
import { vexKey } from '../../score/liveNotes';
import { useKeysStore } from '../../state/keysStore';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Markdown } from '../../ui/Markdown';

type StepProps<T extends Step['tipo']> = { step: Extract<Step, { tipo: T }>; done: boolean; onComplete: () => void };

function Done({ text = '¡Eso es!' }: { text?: string }) {
  return <p className="font-titulo text-lg text-ok drop-shadow-[0_0_8px_var(--color-ok)]">✓ {text}</p>;
}

export function ExplanationStep({ step, onComplete }: StepProps<'explicacion'>) {
  const narration = useSettingsStore((state) => state.narration);

  useEffect(() => {
    onComplete();
    if (narration) narrate(step.texto);
    return stopNarration;
  }, [step]); // se narra una vez al llegar al paso

  // Algunas explicaciones suenan con el metrónomo de fondo
  useEffect(() => {
    if (!step.metronomo) return;
    void startClock({ bpm: step.metronomo, clicksPerBar: 4 });
    return stopClock;
  }, [step.metronomo]);

  return (
    <div className="space-y-5">
      <Markdown text={step.texto} className="text-xl leading-relaxed" />
      <div className="flex flex-wrap items-center gap-3 text-sm text-texto-2">
        <Button variant="secondary" onClick={() => narrate(step.texto)}>
          🔊 Escuchar
        </Button>
        {step.metronomo && <span className="font-datos text-acento">Metrónomo a {step.metronomo} BPM</span>}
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
  const keyboard = KEYBOARD_RANGES[keyboardSize];

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const held = Object.keys(useKeysStore.getState().active).map(Number);
        const result = pruebaloNoteOn(step, latest.current, event.midi, event.velocity, held, keyboard);
        if (result.outcome === 'ignored') return;
        latest.current = result.state;
        setState(result.state);
        if (result.outcome === 'wrong') setFeedback(`${result.reason === 'nota' ? `Esa fue ${noteName(event.midi, naming)}. ` : ''}${WRONG_TEXT[result.reason!]}`);
        else setFeedback(null);
        if (result.outcome === 'done') onComplete();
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
      onComplete();
    } else setWrong((current) => [...current, index]);
  };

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
              {option}
            </button>
          );
        })}
      </div>
      <div className="min-h-8" aria-live="polite">
        {right ? <Done text="¡Correcto!" /> : wrong.length > 0 && <p className="text-tarde">Casi. Intenta otra vez.</p>}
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
          if (next >= step.aciertos) onComplete();
          else setTarget(nextReadingNote(pool, current));
        } else {
          setStreak(0);
          setMiss(event.midi);
        }
      }),
    [step],
  );

  const [letterKey] = vexKey(target).split('/');
  return (
    <div className="space-y-5">
      <p className="etiqueta">{step.titulo ?? 'Lectura'}</p>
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

export function CapsuleStep({ step, onComplete }: StepProps<'capsula'>) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    onComplete();
    loadText(step.markdown).then(setText, () => setText('No se pudo cargar la cápsula.'));
  }, [step]);
  return (
    <div className="space-y-4">
      <p className="etiqueta">Cápsula de cultura</p>
      {text ? <Markdown text={text} className="leading-relaxed" /> : <p className="font-datos text-sm text-texto-2">Cargando…</p>}
    </div>
  );
}

/** El entrenamiento de oído llega con las herramientas (semana 7). */
export function PendingStep({ onComplete }: { onComplete: () => void }) {
  useEffect(() => onComplete(), []);
  return (
    <div className="space-y-3">
      <p className="etiqueta">Entrenamiento de oído</p>
      <p className="text-texto-2">Este tipo de paso llega con las herramientas de la semana 7. Por ahora puedes seguir.</p>
    </div>
  );
}
