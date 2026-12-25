// Ensayo de los cambios de posición (docs/modulos/03-practica.md, "Cambios de posición"): tocas donde está la mano, la mueves
// durante una pausa y tocas a donde llega. La pausa se acorta en cada vuelta y en la última las teclas ya no se iluminan.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { DRILL_ROUNDS, drillTurns, moveText, type HandMove } from '../../practice/moves';
import { createWaitState, finishWait, waitNoteOn, waitResult } from '../../practice/waitMode';
import { useKeysStore } from '../../state/keysStore';
import { useSettingsStore } from '../../state/settingsStore';
import { bitReact } from '../../ui/bit3d/reactions';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { MiniBit } from '../../ui/MiniBit';
import { usePianoControl } from '../../ui/usePianoControl';
import { ResultsPanel } from './ResultsPanel';
import type { PracticeOutcome } from './useTimedPractice';

const HAND = { right: 'derecha', left: 'izquierda' } as const;
const WRONG_FLASH_MS = 450;
/** En la vuelta sin ver, tras estas equivocadas se enseñan las teclas. */
const ERRORS_TO_SHOW = 2;

type MoveDrillProps = { moves: HandMove[]; minimo: number; header: ReactNode; onResult: (outcome: PracticeOutcome) => void };

export function MoveDrill({ moves, minimo, header, onResult }: MoveDrillProps) {
  const turns = useMemo(() => drillTurns(moves), [moves]);
  const naming = useSettingsStore((state) => state.naming);
  const autoAdvance = useSettingsStore((state) => state.autoAdvance);
  const [index, setIndex] = useState(0);
  const [wait, setWait] = useState(createWaitState);
  const [pausing, setPausing] = useState(false);
  const [wrongKey, setWrongKey] = useState<number | null>(null);
  const [errorsHere, setErrorsHere] = useState(0);

  const finished = wait.finishedAt !== null;
  const turn = turns[Math.min(index, turns.length - 1)];
  const move = moves[turn.move];
  const arriving = !finished && index % 2 === 1;
  const names = (notes: number[]) => notes.map((midi) => noteName(midi, naming)).join(' + ');

  const latest = useRef({ index, wait, pausing });
  latest.current = { index, wait, pausing };
  const report = useRef(onResult);
  report.current = onResult;

  useEffect(() => {
    if (!pausing) return;
    const timer = window.setTimeout(() => setPausing(false), turn.pauseMs);
    return () => window.clearTimeout(timer);
  }, [pausing, turn]);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const now = latest.current;
        // Durante la pausa la mano solo se mueve: las teclas que roce no cuentan
        if (now.pausing || now.index >= turns.length) return;
        const held = Object.keys(useKeysStore.getState().active).map(Number);
        const step = waitNoteOn(now.wait, turns[now.index].notes, held, event.midi, event.t);
        const next = step.advance ? now.index + 1 : now.index;
        const last = next === turns.length;
        const state = last ? finishWait(step.state, event.t) : step.state;
        const pause = step.advance && !last && turns[next].pauseMs > 0;
        // Un acorde llega en varias notas antes de que React vuelva a dibujar
        latest.current = { index: next, wait: state, pausing: pause };
        setWait(state);
        if (step.wrong) {
          bitReact('miss');
          setWrongKey(event.midi);
          setErrorsHere((count) => count + 1);
          window.setTimeout(() => setWrongKey((key) => (key === event.midi ? null : key)), WRONG_FLASH_MS);
        }
        if (!step.advance) return;
        bitReact('good');
        setErrorsHere(0);
        setIndex(next);
        setPausing(pause);
        if (last) {
          const { precision, stars } = waitResult(state);
          report.current({ precision, stars, passed: precision * 100 >= minimo, played: true });
        }
      }),
    [turns, minimo],
  );

  const restart = () => {
    setIndex(0);
    setWait(createWaitState());
    setPausing(false);
    setErrorsHere(0);
  };
  usePianoControl(finished && autoAdvance, { onLowest: restart });

  const shown = turn.shown || errorsHere >= ERRORS_TO_SHOW;
  const result = finished ? waitResult(wait) : null;

  const spot = (which: 'from' | 'to', title: string) => {
    const active = !finished && (which === 'to') === arriving;
    return (
      <div className={`min-w-40 rounded-lg border px-5 py-2.5 transition ${active ? 'border-acento bg-acento/10 shadow-[0_0_18px_var(--color-acento)]' : 'border-linea opacity-70'}`}>
        <p className="etiqueta">
          {title} · compás {move[which].measure}
        </p>
        <p className="mt-1 font-datos text-2xl">{shown ? names(move[which].notes) : '¿?'}</p>
      </div>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {header}
      <section className="tarjeta min-h-32 flex-1">
        <div className="tarjeta-cuerpo">
          <div className="absolute inset-0 flex flex-col items-center overflow-y-auto px-5 py-3 text-center">
            <div className="my-auto flex flex-col items-center gap-3">
              <p className="text-lg">
                {moves.length > 1 && (
                  <span className="text-texto-2">
                    Cambio {turn.move + 1} de {moves.length}:{' '}
                  </span>
                )}
                la mano {HAND[move.hand]} <strong>{moveText(move)}</strong>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                {spot('from', 'Sale de')}
                <span className={`font-datos text-3xl ${pausing ? 'animate-pulse text-tarde' : 'text-texto-2'}`} aria-hidden>
                  ⟶
                </span>
                {spot('to', 'Llega a')}
              </div>
              <div className="flex items-center gap-3">
                <MiniBit size="size-14" />
                <p className="min-h-8 font-datos text-xl" aria-live="polite">
                  {finished ? null : pausing ? (
                    <span className="text-tarde">Pausa: mueve la mano y colócala sin tocar</span>
                  ) : !shown ? (
                    <span className="text-acento">{arriving ? 'Ahora llega sin ver las teclas' : 'De memoria: toca de donde sale'}</span>
                  ) : (
                    <>
                      <span className="text-texto-2">Toca: </span>
                      <span className="text-acento">{names(turn.notes)}</span>
                    </>
                  )}
                </p>
              </div>
              <ol className="flex flex-wrap justify-center gap-2 font-datos text-sm" aria-label="Vueltas">
                {DRILL_ROUNDS.map((round, i) => (
                  <li
                    key={round.text}
                    aria-current={i === turn.round ? 'step' : undefined}
                    className={`rounded-md border px-2.5 py-1 ${i === turn.round ? 'border-acento text-acento' : i < turn.round ? 'border-ok/50 text-ok' : 'border-linea text-texto-2'}`}
                  >
                    {i < turn.round && '✓ '}
                    {round.text}
                  </li>
                ))}
              </ol>
            </div>
          </div>
          {result && (
            <div className="absolute inset-0 z-10 flex items-start justify-center overflow-y-auto bg-fondo/70 p-4 backdrop-blur-sm">
              <ResultsPanel
                passed={result.precision * 100 >= minimo}
                stars={result.stars}
                precision={result.precision}
                stats={[
                  { label: 'Correctas', value: result.correct, className: 'text-ok' },
                  { label: 'Errores', value: result.errors, className: 'text-error' },
                ]}
                best={`Necesitas ${minimo} % para seguir.`}
                onRetry={restart}
                onClose={restart}
              />
            </div>
          )}
        </div>
      </section>
      <div className="shrink-0">
        <LiveKeyboard compact expected={shown && !finished ? turn.notes : []} wrong={wrongKey !== null ? [wrongKey] : []} />
      </div>
    </div>
  );
}
