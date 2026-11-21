// Entrenamiento auditivo (docs/modulos/08-herramientas.md): intervalos, acordes y melodías para repetir.
import { useEffect, useRef, useState } from 'react';
import { playNote } from '../../audio/output';
import { unlockAudio } from '../../audio/piano';
import { INTERVALS } from '../../lessons/notes';
import { midiBus } from '../../midi/bus';
import { QUALITIES } from '../../music/chords';
import { noteName } from '../../music/notes';
import { grantAchievement } from '../../progress/progress';
import { useSettingsStore } from '../../state/settingsStore';
import {
  CHORD_SETS,
  chordRound,
  echoNote,
  INTERVAL_SETS,
  intervalRound,
  MELODY_MIN,
  melodyRound,
  nextMelodyLength,
  SHARP_EAR_STREAK,
  type EarLevel,
  type EarMode,
} from '../../tools/ear';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';

const NOTE_MS = 600;

/** Toca grupos de notas uno después de otro; las notas de un grupo suenan juntas. */
function playGroups(groups: number[][]): void {
  void unlockAudio().then(() => {
    groups.forEach((group, i) => {
      window.setTimeout(() => group.forEach((midi) => playNote(midi, 85, true)), i * (NOTE_MS + 80));
      window.setTimeout(() => group.forEach((midi) => playNote(midi, 0, false)), i * (NOTE_MS + 80) + NOTE_MS);
    });
  });
}

type Round = { midis: number[]; answer: string };

function newRound(mode: EarMode, level: EarLevel): Round {
  return mode === 'acordes' ? chordRound(CHORD_SETS[level]) : intervalRound(INTERVAL_SETS[level]);
}

function answerName(mode: EarMode, code: string): string {
  if (mode === 'acordes') return QUALITIES.find((item) => item.id === code)?.name ?? code;
  return INTERVALS[code]?.name ?? code;
}

/** Intervalos y acordes: Bit toca y el alumno elige la respuesta. */
function Quiz({ mode, level, harmonic }: { mode: 'intervalos' | 'acordes'; level: EarLevel; harmonic: boolean }) {
  const [round, setRound] = useState(() => newRound(mode, level));
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState({ hits: 0, total: 0, streak: 0, best: 0 });
  const options = mode === 'acordes' ? CHORD_SETS[level] : INTERVAL_SETS[level];

  const play = (current: Round) => playGroups(mode === 'acordes' || harmonic ? [current.midis] : current.midis.map((midi) => [midi]));

  const choose = (code: string) => {
    if (answer) return;
    setAnswer(code);
    const right = code === round.answer;
    const streak = right ? score.streak + 1 : 0;
    setScore({ hits: score.hits + (right ? 1 : 0), total: score.total + 1, streak, best: Math.max(score.best, streak) });
    if (mode === 'intervalos' && streak === SHARP_EAR_STREAK) void grantAchievement('oido-fino');
  };

  const next = () => {
    const fresh = newRound(mode, level);
    setRound(fresh);
    setAnswer(null);
    play(fresh);
  };

  return (
    <div className="space-y-3">
      <p className="text-texto-2">
        {mode === 'acordes' ? 'Bit toca un acorde. ¿Cómo suena?' : `Bit toca dos notas ${harmonic ? 'juntas' : 'una después de otra'}. ¿Qué distancia hay?`}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => play(round)} data-sonido="no">🔊 {score.total === 0 && !answer ? 'Escuchar' : 'Otra vez'}</Button>
        {answer && (
          <Button variant="secondary" onClick={next}>
            Siguiente →
          </Button>
        )}
        <span className="font-datos text-sm">
          Aciertos {score.hits} de {score.total} · seguidos {score.streak} · mejor racha {score.best}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {options.map((code) => {
          const state = answer === null ? 'idle' : code === round.answer ? 'right' : code === answer ? 'wrong' : 'idle';
          return (
            <button
              key={code}
              type="button"
              onClick={() => choose(code)}
              className={`rounded-md border px-4 py-3 text-left transition ${
                state === 'right'
                  ? 'border-ok bg-ok/15 text-ok'
                  : state === 'wrong'
                    ? 'border-error/60 bg-error/10 text-error'
                    : 'border-linea bg-superficie/60 hover:border-primario hover:text-primario'
              }`}
            >
              {answerName(mode, code)}
            </button>
          );
        })}
      </div>
      <div className="min-h-8" aria-live="polite">
        {answer &&
          (answer === round.answer ? (
            <p className="text-ok">¡Bien! {mode === 'intervalos' && score.streak >= 5 ? `Llevas ${score.streak} seguidos.` : ''}</p>
          ) : (
            <p className="text-tarde">
              Era {mode === 'acordes' ? 'un acorde' : 'una'} {answerName(mode, round.answer)}. Escúchalo otra vez y sigue.
            </p>
          ))}
        {mode === 'intervalos' && <p className="text-sm text-texto-2">Logro "Oído fino": {SHARP_EAR_STREAK} intervalos seguidos sin error.</p>}
      </div>
    </div>
  );
}

/** Melodías: Bit toca unas notas y el alumno las repite en el teclado. */
function Echo() {
  const naming = useSettingsStore((state) => state.naming);
  const [length, setLength] = useState(MELODY_MIN);
  const [melody, setMelody] = useState(() => melodyRound(MELODY_MIN));
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<'idle' | 'done' | 'wrong'>('idle');
  const [wrongNote, setWrongNote] = useState<number | null>(null);
  const latest = useRef({ melody, index, result });
  latest.current = { melody, index, result };

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const current = latest.current;
        if (current.result !== 'idle') return;
        const outcome = echoNote(current.melody, current.index, event.midi);
        setIndex(outcome.index);
        if (outcome.outcome === 'wrong') {
          setResult('wrong');
          setWrongNote(event.midi);
        } else if (outcome.outcome === 'done') setResult('done');
      }),
    [],
  );

  const start = (nextLength: number) => {
    const fresh = melodyRound(nextLength);
    setLength(nextLength);
    setMelody(fresh);
    setIndex(0);
    setResult('idle');
    setWrongNote(null);
    playGroups(fresh.map((midi) => [midi]));
  };

  const retry = () => {
    setIndex(0);
    setResult('idle');
    setWrongNote(null);
    playGroups(melody.map((midi) => [midi]));
  };

  return (
    <div className="space-y-4">
      <p className="text-texto-2">
        Bit toca {length} notas con la mano en posición de Do (de Do4 a Sol4). Repítelas en el teclado. Si aciertas, la siguiente trae una nota más.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => playGroups(melody.map((midi) => [midi]))} data-sonido="no">🔊 Escuchar</Button>
        <span className="font-datos text-sm">
          Nota {Math.min(index + 1, melody.length)} de {melody.length}
        </span>
      </div>
      <div className="flex gap-1.5" aria-label={`${index} de ${melody.length}`}>
        {melody.map((_, i) => (
          <span key={i} className={`h-2 w-8 rounded-full ${i < index || result === 'done' ? 'bg-ok shadow-[0_0_8px_var(--color-ok)]' : 'bg-linea'}`} />
        ))}
      </div>
      <div className="min-h-10" aria-live="polite">
        {result === 'done' && (
          <p className="text-ok">
            ¡Igualita!{' '}
            <button type="button" className="text-primario hover:underline" onClick={() => start(nextMelodyLength(length, true))}>
              Siguiente melodía →
            </button>
          </p>
        )}
        {result === 'wrong' && (
          <p className="text-tarde">
            Esa fue {wrongNote !== null ? noteName(wrongNote, naming) : 'otra'}. Era {noteName(melody[index] ?? melody[0], naming)}.{' '}
            <button type="button" className="text-primario hover:underline" onClick={retry}>
              Otra vez la misma
            </button>{' '}
            ·{' '}
            <button type="button" className="text-primario hover:underline" onClick={() => start(nextMelodyLength(length, false))}>
              Una más corta
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

export function EarTool() {
  const [mode, setMode] = useState<EarMode>('intervalos');
  const [level, setLevel] = useState<EarLevel>('basico');
  const [harmonic, setHarmonic] = useState(false);

  return (
    <div className="space-y-4">
      <Card title="Entrenamiento de oído">
        <div className="mb-5 flex flex-wrap gap-4">
          <Toggle
            label="Qué escuchas"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'intervalos', text: 'Intervalos' },
              { value: 'acordes', text: 'Acordes' },
              { value: 'melodias', text: 'Melodías' },
            ]}
          />
          {mode !== 'melodias' && (
            <Toggle
              label="Opciones"
              value={level}
              onChange={setLevel}
              options={[
                { value: 'basico', text: mode === 'acordes' ? 'Mayor y menor' : '4 intervalos' },
                { value: 'todos', text: mode === 'acordes' ? 'Con dim y aum' : 'Todos' },
              ]}
            />
          )}
          {mode === 'intervalos' && (
            <Toggle
              label="Cómo suenan"
              value={harmonic ? 'juntas' : 'separadas'}
              onChange={(value) => setHarmonic(value === 'juntas')}
              options={[
                { value: 'separadas', text: 'Una tras otra' },
                { value: 'juntas', text: 'Juntas' },
              ]}
            />
          )}
        </div>
        {mode === 'melodias' ? <Echo /> : <Quiz key={`${mode}-${level}`} mode={mode} level={level} harmonic={harmonic} />}
      </Card>
      {mode === 'melodias' && <LiveKeyboard compact />}
    </div>
  );
}
