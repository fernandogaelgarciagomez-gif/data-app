import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { createWaitState, finishWait, waitNoteOn, waitResult, type WaitState } from '../../practice/waitMode';
import { loadLibrary, scoreUrl, type ScoreEntry } from '../../score/library';
import { ScoreViewer, type CursorState, type ScoreViewerHandle } from '../../score/ScoreViewer';
import { useKeysStore } from '../../state/keysStore';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';

type Mode = 'espera' | 'ver';

const START: CursorState = { expected: [], atStart: true, atEnd: false };
const WRONG_FLASH_MS = 450;

function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Cronómetro que avanza mientras la práctica está en curso. */
function Elapsed({ wait }: { wait: WaitState }) {
  const [now, setNow] = useState(() => performance.now());
  const running = wait.startedAt !== null && wait.finishedAt === null;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(performance.now()), 500);
    return () => window.clearInterval(timer);
  }, [running]);
  if (wait.startedAt === null) return <>0:00</>;
  return <>{formatTime((wait.finishedAt ?? now) - wait.startedAt)}</>;
}

function Stars({ count }: { count: number }) {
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

export function ScoreScreen() {
  const { id } = useParams();
  const [entry, setEntry] = useState<ScoreEntry | null | undefined>(undefined);
  const [cursor, setCursor] = useState<CursorState>(START);
  const [mode, setMode] = useState<Mode>('espera');
  const [wait, setWait] = useState<WaitState>(createWaitState);
  const [wrongKey, setWrongKey] = useState<number | null>(null);
  const viewer = useRef<ScoreViewerHandle>(null);
  const naming = useSettingsStore((state) => state.naming);

  // Valores actuales para los listeners del bus
  const latest = useRef({ cursor, mode, wait });
  latest.current = { cursor, mode, wait };

  useEffect(() => {
    loadLibrary().then(
      (entries) => setEntry(entries.find((item) => item.id === id) ?? null),
      () => setEntry(null),
    );
  }, [id]);

  const restart = () => {
    viewer.current?.reset();
    setWait(createWaitState());
    setWrongKey(null);
  };

  // En modo espera los silencios se saltan solos, y al llegar al final se detiene el cronómetro.
  useEffect(() => {
    if (mode !== 'espera') return;
    if (cursor.atEnd) setWait((current) => (current.startedAt !== null ? finishWait(current, performance.now()) : current));
    else if (cursor.expected.length === 0) viewer.current?.next();
  }, [cursor, mode]);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const { cursor: current, mode: currentMode, wait: state } = latest.current;
        if (currentMode !== 'espera' || current.atEnd) return;
        const held = Object.keys(useKeysStore.getState().active).map(Number);
        const step = waitNoteOn(state, current.expected, held, event.midi, event.t);
        latest.current.wait = step.state;
        setWait(step.state);
        if (step.wrong) {
          setWrongKey(event.midi);
          window.setTimeout(() => setWrongKey((key) => (key === event.midi ? null : key)), WRONG_FLASH_MS);
        }
        if (step.advance) viewer.current?.next();
      }),
    [],
  );

  // Flechas izquierda/derecha para mover el cursor
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
      if (event.key === 'ArrowRight') viewer.current?.next();
      if (event.key === 'ArrowLeft') viewer.current?.previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (entry === undefined) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  if (entry === null) {
    return (
      <div className="space-y-4">
        <p className="text-error">No encontramos esa partitura.</p>
        <Link to="/partituras" className="text-primario hover:underline">
          ← Volver a Partituras
        </Link>
      </div>
    );
  }

  const finished = mode === 'espera' && wait.finishedAt !== null;
  const result = finished ? waitResult(wait) : null;
  const expectedNames = cursor.expected.map((midi) => noteName(midi, naming)).join(' + ');

  let hint: ReactNode = null;
  if (mode === 'espera' && !cursor.atEnd && wait.lastWrong) {
    hint = (
      <>
        <span className="text-error">Esa fue {noteName(wait.lastWrong.midi, naming)}.</span>{' '}
        <span className="text-texto-2">Busca</span> <span className="text-acento">{expectedNames}</span>
      </>
    );
  } else if (!cursor.atEnd && cursor.expected.length > 0) {
    hint = (
      <>
        <span className="text-texto-2">Toca: </span>
        <span className="text-acento">{expectedNames}</span>
      </>
    );
  }

  return (
    // Todo cabe en la pantalla: la partitura toma el espacio libre y se desplaza por dentro siguiendo el cursor.
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <Link to="/partituras" className="font-datos text-xs uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
          ← Partituras
        </Link>
        <h1 className="texto-neon font-titulo text-2xl font-bold">{entry.titulo}</h1>
        <p className="text-sm text-texto-2">
          {entry.compositor === 'Data' ? 'Ejercicio original de Data' : entry.compositor} · Unidad {entry.unidad} · {entry.tempo} BPM
        </p>
      </header>

      <section className="tarjeta">
        <div className="tarjeta-cuerpo flex flex-wrap items-end gap-x-6 gap-y-3 px-4 py-3">
          <div className="w-60">
            <Toggle
              label="Modo"
              value={mode}
              options={[
                { value: 'espera', text: 'Espera' },
                { value: 'ver', text: 'Solo ver' },
              ]}
              onChange={(value) => {
                setMode(value);
                restart();
              }}
            />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={restart} disabled={cursor.atStart && wait.startedAt === null} aria-label="Volver al inicio">
              ⏮
            </Button>
            <Button variant="secondary" onClick={() => viewer.current?.previous()} disabled={cursor.atStart}>
              ◀
            </Button>
            <Button variant="secondary" onClick={() => viewer.current?.next()} disabled={cursor.atEnd}>
              ▶
            </Button>
          </div>
          {mode === 'espera' && (
            <dl className="flex gap-6 font-datos">
              <div>
                <dt className="etiqueta">Correctas</dt>
                <dd className="text-xl text-ok">{wait.correct}</dd>
              </div>
              <div>
                <dt className="etiqueta">Errores</dt>
                <dd className="text-xl text-error">{wait.errors}</dd>
              </div>
              <div>
                <dt className="etiqueta">Tiempo</dt>
                <dd className="text-xl">
                  <Elapsed wait={wait} />
                </dd>
              </div>
            </dl>
          )}
          <p className="ml-auto min-h-6 font-datos text-sm" aria-live="polite">
            {hint}
          </p>
        </div>
      </section>

      <section className="tarjeta min-h-40 flex-1">
        <div className="tarjeta-cuerpo">
          <div className="absolute inset-0 overflow-y-auto px-4 py-2">
            <ScoreViewer ref={viewer} url={scoreUrl(entry)} onCursorChange={setCursor} />
          </div>

          {result && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-fondo/70 p-4 backdrop-blur-sm">
              <section className="tarjeta" aria-labelledby="resultado">
                <div className="tarjeta-cuerpo flex flex-wrap items-center gap-8 p-6">
                  <div>
                    <p className="etiqueta">Resultado</p>
                    <h2 id="resultado" className="font-titulo text-2xl font-bold">
                      {result.passed ? '¡Lo lograste!' : 'Casi. Vamos otra vez, sin prisa.'}
                    </h2>
                    <Stars count={result.stars} />
                  </div>
                  <dl className="flex gap-8 font-datos">
                    <div>
                      <dt className="etiqueta">Precisión</dt>
                      <dd className="texto-neon text-4xl">{Math.round(result.precision * 100)}%</dd>
                    </div>
                    <div>
                      <dt className="etiqueta">Errores</dt>
                      <dd className="text-4xl">{result.errors}</dd>
                    </div>
                    <div>
                      <dt className="etiqueta">Tiempo</dt>
                      <dd className="text-4xl">{formatTime(result.totalMs)}</dd>
                    </div>
                  </dl>
                  <Button className="ml-auto" onClick={restart}>
                    Otra vez
                  </Button>
                </div>
              </section>
            </div>
          )}
        </div>
      </section>

      <LiveKeyboard compact expected={cursor.atEnd ? [] : cursor.expected} wrong={wrongKey !== null ? [wrongKey] : []} />
    </div>
  );
}
