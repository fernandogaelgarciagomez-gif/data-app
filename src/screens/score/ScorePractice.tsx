import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { liveVerdicts } from '../../practice/cascade';
import { windowsFor } from '../../practice/grader';
import { clicksPerBar, meterFrom } from '../../practice/metronome';
import { handsIn, planRun, SPEEDS, type Hands } from '../../practice/session';
import { createWaitState, finishWait, waitNoteOn, waitResult, waitTarget, type WaitState } from '../../practice/waitMode';
import { recordAttempt, toastError } from '../../progress/progress';
import { scoreSource, scoreUrl, type ScoreEntry } from '../../score/library';
import { ScoreViewer, type CursorState, type ScoreViewerHandle } from '../../score/ScoreViewer';
import { parseScore, type ParsedScore } from '../../score/timeline';
import { useKeysStore } from '../../state/keysStore';
import { useSettingsStore, type PracticeView } from '../../state/settingsStore';
import { BeatLights } from '../../ui/BeatLights';
import { Button } from '../../ui/Button';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';
import { bitReact } from '../../ui/bit3d/reactions';
import { MiniBit } from '../../ui/MiniBit';
import { Cascade } from './Cascade';
import { ResultsPanel, type Stat } from './ResultsPanel';
import { useTimedPractice, type PracticeOutcome } from './useTimedPractice';

export type PracticeMode = 'espera' | 'tiempo' | 'ver';

const START: CursorState = { expected: [], atStart: true, atEnd: false, beat: 0 };
const WRONG_FLASH_MS = 450;

const HANDS_TEXT: Record<Hands, string> = { both: 'Ambas', right: 'Derecha', left: 'Izquierda' };
const VIEWS: { value: PracticeView; text: string }[] = [
  { value: 'score', text: 'Partitura' },
  { value: 'cascade', text: 'Cascada' },
];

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

/** Selector compacto para la barra de herramientas de la práctica. */
function Picker<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: { value: T; text: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="etiqueta">{label}</span>
      <select
        className="rounded-md border border-linea bg-superficie-2 px-2 py-1 text-texto disabled:opacity-50"
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const picked = options.find((option) => String(option.value) === event.target.value);
          if (picked) onChange(picked.value);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.text}
          </option>
        ))}
      </select>
    </label>
  );
}

function Check({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex items-center gap-1.5 text-sm ${disabled ? 'opacity-50' : ''}`}>
      <input type="checkbox" className="accent-primario" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

type ScorePracticeProps = {
  entry: ScoreEntry;
  /** Cabecera de la pantalla (título, enlace de regreso). */
  header?: ReactNode;
  /** Para lecciones: tempo del paso, modo fijo, mano y mínimo para aprobar. */
  tempo?: number;
  lockedMode?: 'espera' | 'tiempo';
  hands?: Hands;
  /** Para la lección automática: el tramo de compases y la velocidad (en % del tempo) del modo tiempo. */
  span?: { from: number; to: number };
  speed?: number;
  minimo?: number;
  leccionId?: string;
  /** Cuenta como canción para los logros (por defecto, si la partitura es de tipo canción). */
  cancion?: boolean;
  /** Avisa el resultado de cada intento terminado (las lecciones lo usan para completar el paso). */
  onResult?: (outcome: PracticeOutcome) => void;
  /** Panel encima de la partitura (la explicación automática), si no hay resultados que mostrar. */
  overlay?: ReactNode;
};

/** Partitura con cursor, teclado y práctica en modo espera, tiempo o "solo ver". Se usa en Partituras y en las lecciones. */
export function ScorePractice({
  entry,
  header,
  tempo: tempoOverride,
  lockedMode,
  hands: lessonHands,
  span,
  speed: lessonSpeed,
  minimo = 80,
  leccionId,
  cancion,
  onResult,
  overlay,
}: ScorePracticeProps) {
  const lessonMode = onResult !== undefined;
  const isSong = cancion ?? entry.tipo === 'cancion';
  const tempo = tempoOverride ?? entry.tempo;
  const [score, setScore] = useState<ParsedScore | null>(null);
  const [cursor, setCursor] = useState<CursorState>(START);
  const [mode, setMode] = useState<PracticeMode>(lockedMode ?? 'espera');
  const [wait, setWait] = useState<WaitState>(createWaitState);
  const [wrongKey, setWrongKey] = useState<number | null>(null);
  // Herramientas del modo tiempo
  const [speed, setSpeed] = useState(lessonSpeed ?? 100);
  const [hands, setHands] = useState<Hands>(lessonHands ?? 'both');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState(false);
  const [clickOn, setClickOn] = useState(true);
  const [pendingStart, setPendingStart] = useState(false);
  const viewer = useRef<ScoreViewerHandle>(null);
  const naming = useSettingsStore((state) => state.naming);
  const miniBit = useSettingsStore((state) => state.miniBit);
  const paper = useSettingsStore((state) => state.paperScore);
  const view = useSettingsStore((state) => state.practiceView);
  const setView = useSettingsStore((state) => state.setPracticeView);
  const level = useSettingsStore((state) => state.level);
  const keyboard = useRef<HTMLDivElement>(null);
  const cascade = view === 'cascade';

  // En una partitura de una sola mano, la mano elegida no aplica (ver planRun)
  const activeHands: Hands = score && handsIn(score.notes).size > 1 ? hands : 'both';

  const flashWrong = (midi: number) => {
    setWrongKey(midi);
    window.setTimeout(() => setWrongKey((key) => (key === midi ? null : key)), WRONG_FLASH_MS);
  };

  const timed = useTimedPractice(
    {
      scoreId: entry.id,
      cancion: isSong,
      leccionId,
      minimo,
      score,
      tempo,
      speed,
      hands: activeHands,
      from,
      to,
      repeat,
      autoSpeed,
      clickOn,
      onSpeedChange: setSpeed,
      onWrong: flashWrong,
      onResult,
    },
    viewer,
  );

  // Modo espera con tramo y mano: qué pide la posición del cursor y dónde empieza y termina el tramo
  const waitPlan = useMemo(() => (score ? planRun(score.notes, score.measures, { from, to, hands }) : null), [score, from, to, hands]);
  const target = waitTarget(cursor.expected, cursor.beat, activeHands, waitPlan);
  const fullSpan = !waitPlan || !score || waitPlan.measures.length === score.measures.length;

  // Valores actuales para los listeners del bus
  const latest = useRef({ cursor, mode, wait, timed, target });
  latest.current = { cursor, mode, wait, timed, target };

  // La línea de tiempo (notas, compases, compás) para el modo tiempo
  useEffect(() => {
    let cancelled = false;
    (entry.xml !== undefined ? Promise.resolve(entry.xml) : fetch(scoreUrl(entry)).then((response) => response.text()))
      .then((xml) => {
        if (cancelled) return;
        const parsed = parseScore(xml);
        setScore(parsed);
        setFrom(span?.from ?? parsed.measures[0]?.number ?? 1);
        setTo(span?.to ?? parsed.measures[parsed.measures.length - 1]?.number ?? 1);
      })
      .catch(() => setScore(null));
    return () => {
      cancelled = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- el tramo se fija al montar: la lección automática cambia la `key` en cada paso
  }, [entry]);

  const restart = () => {
    timed.stop();
    viewer.current?.reset();
    setWait(createWaitState());
    setWrongKey(null);
  };

  // Desde los resultados: practicar un tramo en loop (se arranca después de aplicar los cambios)
  useEffect(() => {
    if (!pendingStart) return;
    setPendingStart(false);
    void timed.start();
  }, [pendingStart, timed]);

  const practiceSpan = (spanFrom: number, spanTo: number, spanSpeed?: number) => {
    setFrom(spanFrom);
    setTo(spanTo);
    setRepeat(true);
    if (spanSpeed) setSpeed(spanSpeed);
    timed.dismiss();
    setPendingStart(true);
  };

  // En modo espera los silencios (y las posiciones de la otra mano) se saltan solos, el cursor empieza en el tramo
  // elegido y al llegar al final del tramo se detiene el cronómetro.
  useEffect(() => {
    if (mode !== 'espera') return;
    const { target: here, wait: state } = latest.current;
    if (here.beforeSpan) {
      if (state.startedAt === null && waitPlan) viewer.current?.seek(waitPlan.offsetBeats);
      return;
    }
    if (cursor.atEnd || here.pastSpan) setWait((current) => (current.startedAt !== null ? finishWait(current, performance.now()) : current));
    else if (here.expected.length === 0) viewer.current?.next();
  }, [cursor, mode, waitPlan]);

  // Al terminar en modo espera se guarda el intento y se avisa a la lección.
  const waitScore = mode === 'espera' && wait.finishedAt !== null ? waitResult(wait) : null;
  useEffect(() => {
    if (!waitScore) return;
    const passed = waitScore.precision * 100 >= minimo;
    void recordAttempt({
      partituraId: entry.id,
      leccionId,
      bpm: tempo,
      modo: 'espera',
      manos: activeHands,
      completa: fullSpan && activeHands === 'both',
      cancion: isSong,
      precision: waitScore.precision,
      estrellas: waitScore.stars,
    }).catch(toastError('No se pudo guardar este intento.'));
    onResult?.({ precision: waitScore.precision, stars: waitScore.stars, passed });
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- un aviso por intento terminado, con los valores de ese momento
  }, [wait.finishedAt]);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const { cursor: current, mode: currentMode, wait: state, target: here } = latest.current;
        if (currentMode !== 'espera' || current.atEnd || here.beforeSpan || here.pastSpan) return;
        const held = Object.keys(useKeysStore.getState().active).map(Number);
        const step = waitNoteOn(state, here.expected, held, event.midi, event.t);
        latest.current.wait = step.state;
        setWait(step.state);
        if (step.wrong) flashWrong(event.midi);
        if (step.advance) viewer.current?.next();
        if (step.wrong) bitReact('miss');
        else if (step.advance) bitReact('good');
      }),
    [],
  );

  // Atajos: flechas para mover el cursor; en modo tiempo, Espacio empieza o detiene y R vuelve a empezar.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement) {
        if (['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
        // Sobre un botón, Espacio y Enter lo presionan; las flechas y R sí son atajos, aunque acabes de hacer clic en uno
        if (event.target.tagName === 'BUTTON' && (event.code === 'Space' || event.key === 'Enter')) return;
      }
      const { mode: currentMode, timed: practice } = latest.current;
      if (currentMode === 'tiempo') {
        if (event.code === 'Space') {
          event.preventDefault();
          if (practice.running) practice.stop();
          else void practice.start();
        } else if (event.key === 'r' || event.key === 'R') void practice.start();
        return;
      }
      if (event.key === 'ArrowRight') viewer.current?.next();
      if (event.key === 'ArrowLeft') viewer.current?.previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const timedMode = mode === 'tiempo';
  const timedResult = timedMode ? timed.result : null;

  const meter = score ? meterFrom(score.timeSignature.beats, score.timeSignature.beatType) : '4/4';
  const perBar = clicksPerBar(meter);
  const measureOptions = [...new Set((score?.measures ?? []).map((measure) => measure.number))].map((number) => ({ value: number, text: String(number) }));
  const bothHands = score ? handsIn(score.notes).size > 1 : false;

  const highlighted = cursor.atEnd ? [] : timedMode && timed.running ? timed.expectedAt(cursor.beat) : timedMode ? cursor.expected : target.expected;
  const expectedNames = highlighted.map((midi) => noteName(midi, naming)).join(' + ');

  let hint: ReactNode = null;
  if (timedMode && timed.phase === 'count-in') {
    hint = <span className="text-tarde">Prepárate… {timed.click !== null ? perBar - (timed.click % perBar) : ''}</span>;
  } else if (mode === 'espera' && !cursor.atEnd && wait.lastWrong) {
    hint = (
      <>
        <span className="text-error">Esa fue {noteName(wait.lastWrong.midi, naming)}.</span>{' '}
        <span className="text-texto-2">Busca</span> <span className="text-acento">{expectedNames}</span>
      </>
    );
  } else if (!cursor.atEnd && highlighted.length > 0) {
    hint = (
      <>
        <span className="text-texto-2">Toca: </span>
        <span className="text-acento">{expectedNames}</span>
      </>
    );
  } else if (timedMode && !timed.running && !timedResult) {
    hint = <span className="text-texto-2">Espacio para empezar</span>;
  }

  const live = timed.live?.counts;
  const verdicts =
    cascade && timedMode && timed.live && (timed.running || timedResult)
      ? liveVerdicts(timed.live.notes, performance.now(), windowsFor(level, (tempo * speed) / 100).late)
      : undefined;

  // Bit reacciona en el modo tiempo: verde al tocar a tiempo, ámbar al equivocarte o tocar de más
  const lastCounts = useRef(live);
  useEffect(() => {
    const before = lastCounts.current;
    lastCounts.current = live;
    if (!live || !before) return;
    if (live.wrong + live.extra > before.wrong + before.extra) bitReact('miss');
    else if (live.onTime > before.onTime) bitReact('good');
  }, [live]);
  const passedText = lessonMode ? `Necesitas ${minimo} % para seguir.` : undefined;

  let results: ReactNode = null;
  if (waitScore) {
    results = (
      <ResultsPanel
        passed={waitScore.precision * 100 >= minimo}
        stars={waitScore.stars}
        precision={waitScore.precision}
        stats={[
          { label: 'Correctas', value: waitScore.correct, className: 'text-ok' },
          { label: 'Errores', value: waitScore.errors, className: 'text-error' },
          { label: 'Tiempo', value: formatTime(waitScore.totalMs) },
        ]}
        best={passedText}
        onRetry={restart}
        onClose={restart}
      />
    );
  } else if (timedResult) {
    const { grade, previousBest } = timedResult;
    const stats: Stat[] = [
      { label: 'A tiempo', value: grade.counts.onTime, className: 'text-ok' },
      { label: 'Fuera de tiempo', value: grade.counts.late, className: 'text-tarde' },
      { label: 'Equivocadas', value: grade.counts.wrong, className: 'text-error' },
      { label: 'Omitidas', value: grade.counts.missed, className: 'text-omitida' },
      { label: 'Extra', value: grade.counts.extra },
    ];
    let best: ReactNode;
    if (lessonMode) best = passedText;
    else if (!timedResult.isFullRun) best = `Tramo ${from}–${to} · ${timedResult.speed} %`;
    else if (previousBest === undefined) best = 'Primer intento guardado';
    else if (grade.precision > previousBest) best = `¡Nuevo récord! Antes: ${Math.round(previousBest * 100)} %`;
    else best = `Tu mejor: ${Math.round(previousBest * 100)} %`;
    results = (
      <ResultsPanel
        passed={grade.precision * 100 >= minimo}
        stars={grade.stars}
        precision={grade.precision}
        stats={stats}
        map={timedResult.map}
        take={timedResult.take}
        span={lessonMode ? null : timedResult.span}
        best={best}
        onRetry={() => void timed.start()}
        onClose={timed.dismiss}
        onPractice={lessonMode ? undefined : practiceSpan}
      />
    );
  }

  return (
    // Todo cabe en la pantalla: la partitura toma el espacio libre y se desplaza por dentro siguiendo el cursor.
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {header}

      <section className="tarjeta">
        {/* El mini Bit va fijo en la esquina con su espacio apartado: si fuera parte de la fila, un aviso largo
            lo mandaría a otra línea y toda la pantalla brincaría */}
        <div className={`tarjeta-cuerpo space-y-3 px-4 py-3 ${miniBit ? 'sm:pr-24' : 'sm:pr-12'}`}>
          <MiniBit className="absolute right-4 top-3" />
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
            {lockedMode ? (
              <div>
                <p className="etiqueta mb-1.5">Modo</p>
                <p className="font-datos text-sm text-acento">
                  {/* En espera no hay tempo que seguir: la partitura espera cada nota */}
                  {lockedMode === 'espera' ? 'Espera' : `Tiempo · ${Math.round((tempo * speed) / 100)} BPM`}
                  {span && ` · compases ${span.from === span.to ? span.from : `${span.from}–${span.to}`}`}
                </p>
              </div>
            ) : (
              <div className="w-72">
                <Toggle
                  label="Modo"
                  value={mode}
                  options={[
                    { value: 'espera', text: 'Espera' },
                    { value: 'tiempo', text: 'Tiempo' },
                    { value: 'ver', text: 'Solo ver' },
                  ]}
                  onChange={(value) => {
                    setMode(value);
                    restart();
                  }}
                />
              </div>
            )}

            <div className="pb-2">
              <Picker label="Vista" value={view} options={VIEWS} onChange={setView} />
            </div>

            {timedMode ? (
              <>
                <Button onClick={timed.running ? timed.stop : () => void timed.start()} disabled={!score} className="min-w-32" data-sonido="no">
                  {timed.running ? '⏹ Detener' : '▶ Empezar'}
                </Button>
                <div className="flex h-10 items-center">
                  <BeatLights perBar={perBar} click={timed.click} countIn={timed.phase === 'count-in'} />
                </div>
                <dl className="flex gap-5 font-datos">
                  <div>
                    <dt className="etiqueta">A tiempo</dt>
                    <dd className="text-xl text-ok">{live?.onTime ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="etiqueta">Tarde</dt>
                    <dd className="text-xl text-tarde">{live?.late ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="etiqueta">Errores</dt>
                    <dd className="text-xl text-error">{(live?.wrong ?? 0) + (live?.extra ?? 0)}</dd>
                  </div>
                  {timed.lastPass && (
                    <div>
                      <dt className="etiqueta">Pasada {timed.lastPass.count}</dt>
                      <dd className="text-xl">{Math.round(timed.lastPass.precision * 100)}%</dd>
                    </div>
                  )}
                </dl>
              </>
            ) : (
              <>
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
                  <dl className="flex gap-4 font-datos">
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
              </>
            )}

            {/* Ancho base fijo: el texto se acomoda adentro y la fila no cambia según lo largo del aviso */}
            <p className="min-h-6 flex-[1_1_6rem] text-right font-datos text-sm" aria-live="polite">
              {hint}
            </p>
          </div>

          {/* En espera también se elige la mano y el tramo; al cambiarlos se empieza de nuevo */}
          {mode === 'espera' && !lessonMode && score && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-linea/60 pt-3">
              {bothHands && (
                <Picker
                  label="Manos"
                  value={hands}
                  options={(['both', 'right', 'left'] as Hands[]).map((value) => ({ value, text: HANDS_TEXT[value] }))}
                  onChange={(value) => {
                    setHands(value);
                    restart();
                  }}
                />
              )}
              <Picker
                label="Desde"
                value={from}
                options={measureOptions}
                onChange={(value) => {
                  setFrom(value);
                  restart();
                }}
              />
              <Picker
                label="Hasta"
                value={to}
                options={measureOptions}
                onChange={(value) => {
                  setTo(value);
                  restart();
                }}
              />
            </div>
          )}

          {timedMode && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-linea/60 pt-3">
              {!lessonMode && (
                <>
                  <Picker
                    label="Velocidad"
                    value={speed}
                    options={SPEEDS.map((value) => ({ value, text: `${value} %` }))}
                    onChange={setSpeed}
                    disabled={timed.running}
                  />
                  {bothHands && (
                    <Picker
                      label="Manos"
                      value={hands}
                      options={(['both', 'right', 'left'] as Hands[]).map((value) => ({ value, text: HANDS_TEXT[value] }))}
                      onChange={setHands}
                      disabled={timed.running}
                    />
                  )}
                  <Picker label="Desde" value={from} options={measureOptions} onChange={setFrom} disabled={timed.running} />
                  <Picker label="Hasta" value={to} options={measureOptions} onChange={setTo} disabled={timed.running} />
                  <Check label="Repetir" checked={repeat} onChange={setRepeat} disabled={timed.running} />
                  {repeat && <Check label="Subir sola" checked={autoSpeed} onChange={setAutoSpeed} disabled={timed.running} />}
                </>
              )}
              <Check label="Metrónomo" checked={clickOn} onChange={setClickOn} disabled={timed.running} />
            </div>
          )}
        </div>
      </section>

      <section className="tarjeta min-h-32 flex-1">
        <div className="tarjeta-cuerpo">
          {/* En la cascada la partitura sigue montada: su cursor es el que lleva la práctica */}
          <div className={`absolute inset-0 overflow-y-auto px-4 py-2 ${paper ? 'papel' : ''} ${cascade ? 'invisible' : ''}`} aria-hidden={cascade || undefined}>
            <ScoreViewer ref={viewer} source={scoreSource(entry)} onCursorChange={setCursor} paper={paper} />
          </div>

          {cascade && score && (
            <Cascade score={score} cursorBeat={cursor.beat} beatNow={timed.beatNow} keyboard={keyboard} hands={mode === 'ver' ? 'both' : activeHands} verdicts={verdicts} />
          )}

          {(results ?? overlay) && (
            <div className="absolute inset-0 z-10 flex items-start justify-center overflow-y-auto bg-fondo/70 p-4 backdrop-blur-sm">
              {results ?? overlay}
            </div>
          )}
        </div>
      </section>

      <div ref={keyboard}>
        <LiveKeyboard compact beams={!cascade} expected={highlighted} wrong={wrongKey !== null ? [wrongKey] : []} />
      </div>
    </div>
  );
}
