import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { fetchContent } from '../../fetchContent';
import { playNote } from '../../audio/output';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { createAccompanist, melodyOnly, type Accompanist } from '../../practice/accompanist';
import { liveVerdicts } from '../../practice/cascade';
import { windowsFor } from '../../practice/grader';
import { fogCells, noteVisible, type MemoryPhase } from '../../practice/memoryFog';
import { countNote, measureAt, tallyScores, type Tally } from '../../practice/hardSpots';
import { clicksPerBar, meterFrom } from '../../practice/metronome';
import { BPM_RANGE, describeSpan, handsIn, parseBpm, planRun, SUGGESTED_SPEED, type Hands } from '../../practice/session';
import { createWaitState, finishWait, waitHelp, waitNoteOn, waitResult, waitTarget, type WaitState } from '../../practice/waitMode';
import { recordAttempt, toastError } from '../../progress/progress';
import { scoreSource, scoreUrl, type ScoreEntry } from '../../score/library';
import { ScoreViewer, type CursorState, type ScoreFog, type ScoreViewerHandle } from '../../score/ScoreViewer';
import { parseScore, type ParsedScore } from '../../score/timeline';
import { useKeysStore } from '../../state/keysStore';
import { PRACTICE_ZOOM, useSettingsStore, type PracticeView } from '../../state/settingsStore';
import { BeatLights } from '../../ui/BeatLights';
import { Button } from '../../ui/Button';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';
import { rangeAround, wholeKeyboard } from '../../ui/keyboardRange';
import { useMedia, usePhoneWidth } from '../../ui/usePhone';
import { usePianoControl } from '../../ui/usePianoControl';
import { bitReact } from '../../ui/bit3d/reactions';
import { MiniBit } from '../../ui/MiniBit';
import { Cascade } from './Cascade';
import { MemoryBar } from './MemoryBar';
import { ResultsPanel, type Stat } from './ResultsPanel';
import { useTimedPractice, type PracticeOutcome } from './useTimedPractice';

export type PracticeMode = 'espera' | 'tiempo' | 'ver';

const START: CursorState = { expected: [], atStart: true, atEnd: false, beat: 0 };
const WRONG_FLASH_MS = 450;
/** De memoria: tras este rato sin tocar, o estas notas equivocadas en el mismo lugar, la app da la nota. */
const BLANK_MS = 10_000;
const BLANK_ERRORS = 3;

const HANDS_TEXT: Record<Hands, string> = { both: 'Ambas', right: 'Derecha', left: 'Izquierda' };
const VIEWS: { value: PracticeView; text: string }[] = [
  { value: 'score', text: 'Partitura' },
  { value: 'cascade', text: 'Notas que caen' },
];

/** Cómo se llama cada modo para el alumno y qué hace (por dentro siguen siendo espera, tiempo y ver). */
export const MODE_TEXT: Record<PracticeMode, { name: string; detail: string }> = {
  espera: { name: 'A mi ritmo', detail: 'La partitura te espera: avanza cuando tocas la nota correcta.' },
  tiempo: { name: 'Con el pulso', detail: 'Toca con el metrónomo: cada nota se califica a tiempo, tarde o equivocada.' },
  ver: { name: 'Solo ver', detail: 'Mira y escucha sin calificar; avanza con las flechas.' },
};

/** La partitura se dibuja un poco más grande que el tamaño de OSMD: se lee mejor desde el banco del piano. */
const SCORE_ZOOM = 1.2;
/** En un celular se lee de cerca y así caben más compases por renglón. */
const PHONE_SCORE_ZOOM = 0.9;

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

/** Dónde hizo falta ayuda y qué repasar: casi siempre falla la unión con el compás anterior. */
function blankText(blanks: number[]): string {
  const sorted = [...blanks].sort((a, b) => a - b);
  if (sorted.length === 1) return `Te quedaste en blanco en el compás ${sorted[0]}. Repásalo desde el compás anterior.`;
  return `Te quedaste en blanco en los compases ${sorted.slice(0, -1).join(', ')} y ${sorted[sorted.length - 1]}. Repásalos desde el compás anterior.`;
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
    <label className="flex items-center justify-between gap-2 text-sm">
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

/** Pulsos por minuto: − y + de 5 en 5, o el número escrito. */
function BpmControl({ bpm, original, onChange, disabled }: { bpm: number; original: number; onChange: (bpm: number) => void; disabled?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = Math.round(bpm);
  const commit = () => {
    const value = draft === null ? null : parseBpm(draft);
    setDraft(null);
    if (value !== null && value !== shown) onChange(value);
  };
  const stepTo = (value: number) => onChange(Math.min(BPM_RANGE.max, Math.max(BPM_RANGE.min, value)));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="etiqueta">BPM</span>
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" className="px-3! py-1!" onClick={() => stepTo(shown - 5)} disabled={disabled || shown <= BPM_RANGE.min} aria-label="Más lento">
            −
          </Button>
          <input
            type="text"
            inputMode="numeric"
            aria-label="Pulsos por minuto"
            className="w-14 rounded-md border border-linea bg-superficie-2 px-1 py-1 text-center font-datos text-lg text-acento disabled:opacity-50"
            value={draft ?? String(shown)}
            disabled={disabled}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          />
          <Button variant="secondary" className="px-3! py-1!" onClick={() => stepTo(shown + 5)} disabled={disabled || shown >= BPM_RANGE.max} aria-label="Más rápido">
            +
          </Button>
        </div>
      </div>
      {shown === Math.round(original) ? (
        <p className="text-right text-sm text-texto-2">La velocidad de la canción</p>
      ) : (
        <button type="button" className="block w-full text-right text-sm text-primario hover:underline disabled:opacity-50" onClick={() => onChange(original)} disabled={disabled}>
          Volver a {Math.round(original)} BPM
        </button>
      )}
    </div>
  );
}

/** Práctica de ayuda en una lección: la pieza más despacio, o solo unos compases. */
type Aid = { span?: { from: number; to: number } };
const FAILS_FOR_HELP = 2;
const STEP_BY_STEP_MEASURES = 8;

type PlayedNote = { midi: number; t: number; held: number[] };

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
  /** El compás anterior al tramo, ya aprendido: se empieza en él y no se califica. */
  entryMeasure?: number;
  speed?: number;
  minimo?: number;
  leccionId?: string;
  /** Cuenta como canción para los logros (por defecto, si la partitura es de tipo canción). */
  cancion?: boolean;
  /** Avisa el resultado de cada intento terminado (las lecciones lo usan para completar el paso). */
  onResult?: (outcome: PracticeOutcome) => void;
  /**
   * En una lección: ayuda para la pieza (más despacio, solo unos compases). Lo que se toca así no cuenta para el paso.
   * `stepByStep`: a dónde lleva Aprender paso a paso, si el paso lo permite.
   */
  lessonHelp?: { stepByStep?: string; /** La pieza es la canción de la lección, aunque este paso sea un ejercicio. */ isSong?: boolean };
  /** Panel encima de la partitura (la explicación automática), si no hay resultados que mostrar. */
  overlay?: ReactNode;
  /**
   * Modo exposición: siempre con las notas que caen, sin las opciones del panel y sin el panel de resultados (los
   * muestra quien lo usa, en `overlay`).
   */
  expo?: boolean;
  /** En modo tiempo, empieza solo en cuanto la partitura está lista (la exposición y Aprender paso a paso). */
  autoStart?: boolean;
  /** En modo espera, solo se toca la melodía, de una nota a la vez, y Bit agrega lo demás con cada nota correcta. */
  accompany?: boolean;
  /** Se ve antes de empezar y se nubla al tocar; en modo espera, la app da la nota si te quedas en blanco. */
  memory?: boolean;
  /** Avisa los compases de la partitura, en orden, cuando ya se leyó. */
  onMeasures?: (numbers: number[]) => void;
};

/** Partitura con cursor, teclado y práctica en modo espera, tiempo o "solo ver". Se usa en Partituras y en las lecciones. */
export function ScorePractice({
  entry,
  header,
  tempo: tempoOverride,
  lockedMode,
  hands: lessonHands,
  span,
  entryMeasure,
  speed: lessonSpeed,
  minimo = 80,
  leccionId,
  cancion,
  onResult,
  lessonHelp,
  overlay,
  expo = false,
  autoStart = false,
  accompany = false,
  memory: lessonMemory = false,
  onMeasures,
}: ScorePracticeProps) {
  const lessonMode = onResult !== undefined;
  const isSong = cancion ?? entry.tipo === 'cancion';
  const tempo = tempoOverride ?? entry.tempo;
  const [score, setScore] = useState<ParsedScore | null>(null);
  // No se pudieron leer las notas: se practica con lo que hay bajo el cursor
  const [unread, setUnread] = useState(false);
  const [cursor, setCursor] = useState<CursorState>(START);
  const [mode, setMode] = useState<PracticeMode>(lockedMode ?? 'espera');
  const [wait, setWait] = useState<WaitState>(createWaitState);
  // En modo espera, qué compases costaron: se guarda con el intento
  const tally = useRef<Tally>({});
  const [wrongKey, setWrongKey] = useState<number | null>(null);
  // Herramientas del modo tiempo
  const [speed, setSpeed] = useState(lessonSpeed ?? 100);
  const [hands, setHands] = useState<Hands>(lessonHands ?? 'both');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState(false);
  const [clickOn, setClickOn] = useState(true);
  const [memoryOn, setMemoryOn] = useState(lessonMemory);
  // De memoria: en qué tiempo de la partitura se está dando la nota, y los compases donde hizo falta
  const [helpBeat, setHelpBeat] = useState<number | null>(null);
  const [blanks, setBlanks] = useState<number[]>([]);
  // Al terminar, ver en la partitura dónde se quedó en blanco (el resultado se quita mientras)
  const [seeBlanks, setSeeBlanks] = useState(false);
  const [pendingStart, setPendingStart] = useState(false);
  const viewer = useRef<ScoreViewerHandle>(null);
  const naming = useSettingsStore((state) => state.naming);
  const paper = useSettingsStore((state) => state.paperScore);
  const view = useSettingsStore((state) => state.practiceView);
  const setView = useSettingsStore((state) => state.setPracticeView);
  const zoom = useSettingsStore((state) => state.practiceZoom);
  const setZoom = useSettingsStore((state) => state.setPracticeZoom);
  // En un celular el panel taparía la partitura: empieza plegado y al abrirlo va encima
  const phoneWidth = usePhoneWidth();
  const phone = phoneWidth !== null;
  const upright = useMedia('(min-height: 501px)');
  const [phonePanel, setPhonePanel] = useState(false);
  const savedPanel = useSettingsStore((state) => state.practicePanel);
  const setSavedPanel = useSettingsStore((state) => state.setPracticePanel);
  const panelOpen = expo || (phone ? phonePanel : savedPanel);
  const setPanelOpen = phone ? setPhonePanel : setSavedPanel;
  const keyboardSize = useSettingsStore((state) => state.keyboardSize);
  const range = useMemo(
    () => wholeKeyboard(keyboardSize, phoneWidth) ?? rangeAround(keyboardSize, phoneWidth ?? 0, score?.notes.map((note) => note.midi) ?? []),
    [keyboardSize, phoneWidth, score],
  );
  const level = useSettingsStore((state) => state.level);
  const keyboard = useRef<HTMLDivElement>(null);
  const memory = memoryOn && mode !== 'ver';
  const cascade = expo || (view === 'cascade' && !seeBlanks);

  // En una partitura de una sola mano, la mano elegida no aplica (ver planRun)
  const activeHands: Hands = score && handsIn(score.notes).size > 1 ? hands : 'both';

  const newFrom = entryMeasure !== undefined ? span?.from : undefined;

  const flashWrong = (midi: number) => {
    setWrongKey(midi);
    window.setTimeout(() => setWrongKey((key) => (key === midi ? null : key)), WRONG_FLASH_MS);
  };

  // Ayuda en las lecciones: se ofrece tras dos intentos sin llegar al mínimo
  const [fails, setFails] = useState(0);
  const [aid, setAid] = useState<Aid | null>(null);
  const report = (outcome: PracticeOutcome) => {
    if (aid) return;
    // Sin tocar nada, quizá se levantó: no cuenta como intento
    if (outcome.passed) setFails(0);
    else if (outcome.played) setFails((count) => count + 1);
    onResult?.(outcome);
  };

  const timed = useTimedPractice(
    {
      scoreId: entry.id,
      fullTempo: tempo >= entry.tempo,
      cancion: isSong && !aid,
      leccionId,
      minimo,
      score,
      tempo,
      speed,
      hands: activeHands,
      from,
      to,
      newFrom,
      repeat,
      autoSpeed,
      clickOn,
      onSpeedChange: setSpeed,
      onWrong: flashWrong,
      onResult: report,
    },
    viewer,
  );

  // Modo espera con tramo y mano: qué pide la posición del cursor y dónde empieza y termina el tramo
  const waitPlan = useMemo(() => (score ? planRun(score.notes, score.measures, { from, to, hands, newFrom }) : null), [score, from, to, hands, newFrom]);
  // Hasta leer las notas no se sabe qué tramo ni qué mano toca: no se pide nada, y lo que se toque espera
  const ready = score !== null || unread;
  const target = waitTarget(ready ? cursor.expected : [], cursor.beat, activeHands, waitPlan);
  const fullSpan = !waitPlan || !score || (waitPlan.leadBeats === 0 && waitPlan.measures.length === score.measures.length);

  // Valores actuales para los listeners del bus
  const latest = useRef({ cursor, mode, wait, timed, target, waitPlan, tempo, memory });
  latest.current = { cursor, mode, wait, timed, target, waitPlan, tempo, memory };

  // Bit toca lo demás con cada nota correcta
  const bit = useRef<Accompanist | null>(null);
  useEffect(() => {
    if (!accompany) return;
    const player = createAccompanist((midi, velocity, on) => playNote(midi, velocity, on));
    bit.current = player;
    return () => {
      player.stop();
      bit.current = null;
    };
  }, [accompany]);

  // La línea de tiempo (notas, compases, compás) para el modo tiempo
  useEffect(() => {
    let cancelled = false;
    (entry.xml !== undefined ? Promise.resolve(entry.xml) : fetchContent(scoreUrl(entry)).then((response) => response.text()))
      .then((xml) => {
        if (cancelled) return;
        const parsed = accompany ? melodyOnly(parseScore(xml)) : parseScore(xml);
        setScore(parsed);
        onMeasures?.([...new Set(parsed.measures.map((measure) => measure.number))]);
        setFrom(entryMeasure ?? span?.from ?? parsed.measures[0]?.number ?? 1);
        setTo(span?.to ?? parsed.measures[parsed.measures.length - 1]?.number ?? 1);
      })
      .catch(() => {
        if (cancelled) return;
        setScore(null);
        setUnread(true);
      });
    return () => {
      cancelled = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- el tramo se fija al montar: la lección automática cambia la `key` en cada paso
  }, [entry]);

  const restart = () => {
    timed.stop();
    viewer.current?.reset();
    setWait(createWaitState());
    tally.current = {};
    early.current = [];
    setWrongKey(null);
    setHelpBeat(null);
    setBlanks([]);
    setSeeBlanks(false);
  };

  // El compás de entrada, para verlo más tenue
  const lead = waitPlan && waitPlan.leadBeats > 0 ? { startBeats: waitPlan.offsetBeats, beats: waitPlan.leadBeats } : undefined;
  const written = useMemo(() => [...new Set((score?.measures ?? []).map((measure) => measure.number))], [score]);
  const knownIndex = entryMeasure === undefined || !score ? undefined : written.indexOf(entryMeasure);

  const spanNumbers = useMemo(() => [...new Set((waitPlan?.measures ?? []).map((measure) => measure.number))], [waitPlan]);
  const currentMeasure = waitPlan?.measures.findLast((measure) => measure.startBeats <= cursor.beat + 1e-6)?.number ?? spanNumbers[0] ?? 1;
  const helping = helpBeat !== null && helpBeat === cursor.beat;
  const recalling = memory && mode === 'espera' && wait.startedAt !== null && wait.finishedAt === null && target.expected.length > 0 && !target.inLead;
  const askHelp = () => {
    if (!recalling || helping) return;
    setHelpBeat(cursor.beat);
    tally.current = countNote(tally.current, currentMeasure, false);
    setBlanks((current) => (current.includes(currentMeasure) ? current : [...current, currentMeasure]));
    setWait(waitHelp);
  };
  const help = useRef(askHelp);
  help.current = askHelp;

  // La niebla: antes de empezar se ve la parte; al tocar se nubla lo que falta
  const memoryPhase: MemoryPhase =
    mode === 'tiempo' ? (timed.running ? 'tocando' : timed.phase === 'done' ? 'fin' : 'antes') : wait.finishedAt !== null ? 'fin' : wait.startedAt !== null ? 'tocando' : 'antes';
  const fog = useMemo<ScoreFog | undefined>(
    () =>
      memory && waitPlan
        ? {
            cells: fogCells(written, waitPlan, cursor.beat, memoryPhase),
            helping,
            start: memoryPhase === 'antes',
            blanks: blanks.map((number) => written.indexOf(number)),
            showBlanks: seeBlanks,
          }
        : undefined,
    [memory, waitPlan, written, cursor, memoryPhase, helping, blanks, seeBlanks],
  );
  const visible = useMemo(
    () => (memory && waitPlan ? (startBeats: number) => noteVisible(startBeats, waitPlan, cursor.beat, memoryPhase, helping) : undefined),
    [memory, waitPlan, cursor, memoryPhase, helping],
  );

  // Se quedó en blanco: mucho rato sin tocar, o varias equivocadas en el mismo lugar
  const errorsBefore = useRef(0);
  useEffect(() => {
    errorsBefore.current = latest.current.wait.slips;
  }, [cursor]);
  useEffect(() => {
    if (!recalling || helping) return;
    if (wait.slips - errorsBefore.current >= BLANK_ERRORS) {
      help.current();
      return;
    }
    const timer = window.setTimeout(() => help.current(), BLANK_MS);
    return () => window.clearTimeout(timer);
  }, [recalling, helping, wait.slips, cursor]);

  // Desde los resultados: practicar un tramo en loop (se arranca después de aplicar los cambios)
  useEffect(() => {
    if (!pendingStart) return;
    setPendingStart(false);
    void timed.start();
  }, [pendingStart, timed]);

  // Espera a que la partitura esté dibujada (el cursor ya avisó dónde está): en una canción larga, dibujarla congela la
  // pantalla y el conteo se perdería
  const drawn = cursor !== START;
  const autoStarted = useRef(false);
  useEffect(() => {
    // De memoria no arranca solo: primero hay que poder verla
    if (!autoStart || lessonMemory || lockedMode !== 'tiempo' || !score || !drawn || autoStarted.current) return;
    autoStarted.current = true;
    if (!latest.current.timed.running) setPendingStart(true);
  }, [autoStart, lessonMemory, lockedMode, score, drawn]);

  const practiceSpan = (spanFrom: number, spanTo: number, spanSpeed?: number) => {
    setFrom(spanFrom);
    setTo(spanTo);
    setRepeat(true);
    if (spanSpeed) setSpeed(spanSpeed);
    timed.dismiss();
    setPendingStart(true);
  };

  const measureNumbers = [...new Set((score?.measures ?? []).map((measure) => measure.number))];
  const firstMeasure = measureNumbers[0] ?? 1;
  const lastMeasure = measureNumbers.at(-1) ?? 1;
  const startAid = (next: Aid) => {
    setAid(next);
    setFrom(next.span?.from ?? firstMeasure);
    setTo(next.span?.to ?? lastMeasure);
    setSpeed(SUGGESTED_SPEED);
    timed.dismiss();
    setPendingStart(true);
  };
  const endAid = () => {
    setAid(null);
    setFrom(firstMeasure);
    setTo(lastMeasure);
    setSpeed(lessonSpeed ?? 100);
    restart();
  };
  // Un ejercicio de 4 compases ya es del tamaño de una parte: ahí no hace falta
  const stepByStep = lessonHelp?.isSong || measureNumbers.length >= STEP_BY_STEP_MEASURES ? lessonHelp?.stepByStep : undefined;
  const stepByStepLink = stepByStep && (
    <Link
      to={stepByStep}
      title="Por partes, cada mano y despacio. Al terminar regresas a este paso."
      className="inline-flex items-center rounded-md border border-linea bg-superficie/60 px-3 py-1.5 text-sm hover:border-primario hover:text-primario"
    >
      🎓 Aprender paso a paso
    </Link>
  );
  const endAidButton = aid && (
    <Button variant="secondary" className="px-3! py-1.5!" onClick={endAid}>
      Tocar la pieza completa
    </Button>
  );
  const helpPanel = (weak: { from: number; to: number } | null) => {
    if (!lessonHelp || (fails < FAILS_FOR_HELP && !aid)) return undefined;
    const slower = timedMode && !(aid && !aid.span);
    if (!slower && !weak && !stepByStepLink && !aid) return undefined;
    return (
      <div className="relative z-10 space-y-2 rounded-md border border-acento/50 bg-acento/5 p-3" role="group" aria-label="Ayuda con la pieza">
        <p className="text-sm">{aid ? 'Esto fue práctica y no cuenta para el paso. Cuando te sientas listo, toca la pieza completa.' : '¿Está difícil? Prueba de otra forma y luego regresas:'}</p>
        <div className="flex flex-wrap gap-2">
          {endAidButton}
          {slower && (
            <Button variant="secondary" className="px-3! py-1.5!" onClick={() => startAid({})}>
              Más despacio ({Math.round((tempo * SUGGESTED_SPEED) / 100)} BPM)
            </Button>
          )}
          {weak && (
            <Button variant="secondary" className="px-3! py-1.5!" onClick={() => startAid({ span: weak })}>
              Solo {describeSpan(weak)}
            </Button>
          )}
          {stepByStepLink}
        </div>
      </div>
    );
  };

  const playInWait = useRef<(note: PlayedNote) => void>(() => {});
  playInWait.current = ({ midi, t, held }) => {
    const { cursor: current, wait: state, target: here, waitPlan: plan, tempo: bpm } = latest.current;
    const step = waitNoteOn(state, here.expected, held, midi, t, !here.inLead);
    latest.current.wait = step.state;
    setWait(step.state);
    const measure = plan ? measureAt(plan, current.beat) : undefined;
    if (measure !== undefined && !here.inLead && (step.wrong || step.advance)) tally.current = countNote(tally.current, measure, step.advance);
    if (step.wrong) flashWrong(midi);
    if (step.advance && plan) bit.current?.follow(plan, current.beat - plan.offsetBeats, bpm);
    if (step.advance) viewer.current?.next();
    if (step.wrong) bitReact('miss');
    else if (step.advance) bitReact('good');
  };
  // Las que llegaron mientras el cursor saltaba hasta la siguiente posición con notas
  const early = useRef<PlayedNote[]>([]);

  // En modo espera los silencios (y las posiciones de la otra mano) se saltan solos, el cursor empieza en el tramo
  // elegido y al llegar al final del tramo se detiene el cronómetro.
  useEffect(() => {
    // Antes del primer aviso del visor no se sabe qué toca: si la partitura ya se dibujó, avanzar se saltaba la primera nota
    if (mode !== 'espera' || cursor === START || !ready) return;
    const { target: here, wait: state } = latest.current;
    if (here.beforeSpan || cursor.atEnd || here.pastSpan) early.current = [];
    if (here.beforeSpan) {
      if (state.startedAt === null && waitPlan) viewer.current?.seek(waitPlan.offsetBeats);
      return;
    }
    if (cursor.atEnd || here.pastSpan) setWait((current) => (current.startedAt !== null ? finishWait(current, performance.now()) : current));
    else if (here.expected.length === 0) viewer.current?.next();
    else {
      // Una por posición: si la primera ya avanzó, las demás esperan a que el cursor avise dónde quedó
      while (early.current.length > 0) {
        const before = latest.current.wait;
        playInWait.current(early.current.shift()!);
        const after = latest.current.wait;
        if (after.correct !== before.correct || here.inLead) break;
      }
    }
  }, [cursor, mode, waitPlan, ready]);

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
      ...(waitPlan && tallyScores(tally.current, waitPlan)),
      ...(blanks.length > 0 && { blancos: blanks }),
    }).catch(toastError('No se pudo guardar este intento.'));
    report({ precision: waitScore.precision, stars: waitScore.stars, passed, played: true });
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- un aviso por intento terminado, con los valores de ese momento
  }, [wait.finishedAt]);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const { cursor: current, mode: currentMode, target: here } = latest.current;
        if (currentMode !== 'espera' || current === START || current.atEnd || here.beforeSpan || here.pastSpan) return;
        const played = { midi: event.midi, t: event.t, held: Object.keys(useKeysStore.getState().active).map(Number) };
        // Se están saltando silencios o notas de la otra mano: se guarda para la posición que sigue
        if (here.expected.length === 0) early.current.push(played);
        else playInWait.current(played);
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
      // De memoria no se adelanta: para eso está «No me acuerdo»
      if (latest.current.memory) return;
      if (event.key === 'ArrowRight') viewer.current?.next();
      if (event.key === 'ArrowLeft') viewer.current?.previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const timedMode = mode === 'tiempo';
  const timedResult = timedMode ? timed.result : null;

  // En las lecciones, la tecla más grave empieza o repite: solo cuando no hay nada que tocar
  const autoAdvance = useSettingsStore((state) => state.autoAdvance);
  const pianoStart = lessonMode && !expo && autoAdvance;
  usePianoControl(pianoStart && score !== null && (timedMode ? !timed.running : waitScore !== null), { onLowest: timedMode ? () => void timed.start() : restart });

  const meter = score ? meterFrom(score.timeSignature.beats, score.timeSignature.beatType) : '4/4';
  const perBar = clicksPerBar(meter);
  const measureOptions = [...new Set((score?.measures ?? []).map((measure) => measure.number))].map((number) => ({ value: number, text: String(number) }));
  const bothHands = score ? handsIn(score.notes).size > 1 : false;

  const highlighted = cursor.atEnd ? [] : timedMode && timed.running ? timed.expectedAt(cursor.beat) : timedMode ? cursor.expected : target.expected;
  // De memoria solo se ilumina la primera nota, para saber dónde empezar, la entrada y la que dio la app
  const revealed = !memory || target.inLead || (timedMode ? !timed.running : wait.startedAt === null || helping);
  const shownKeys = revealed ? highlighted : [];
  const expectedNames = shownKeys.map((midi) => noteName(midi, naming)).join(' + ');

  let hint: ReactNode = null;
  if (timedMode && timed.phase === 'count-in') {
    hint = <span className="text-tarde">Prepárate… {timed.click !== null ? perBar - (timed.click % perBar) : ''}</span>;
  } else if (mode === 'espera' && !cursor.atEnd && wait.lastWrong) {
    hint = (
      <>
        <span className="text-error">Esa fue {noteName(wait.lastWrong.midi, naming)}.</span>{' '}
        <span className="text-texto-2">{revealed ? 'Busca' : 'Recuerda cómo seguía.'}</span> <span className="text-acento">{expectedNames}</span>
      </>
    );
  } else if (memory && memoryPhase === 'fin') {
    hint = <span className="text-texto-2">Terminaste.</span>;
  } else if (!cursor.atEnd && !revealed) {
    hint = <span className="text-texto-2">Sigue de memoria…</span>;
  } else if (!cursor.atEnd && highlighted.length > 0) {
    hint = (
      <>
        <span className="text-texto-2">{!memory || (target.inLead && memoryPhase === 'tocando') ? 'Toca: ' : helping ? 'Sigue: ' : 'Empiezas en: '}</span>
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
        best={
          blanks.length > 0 ? (
            <>
              {passedText} <span className="text-tarde">{blankText(blanks)}</span>{' '}
              <button type="button" className="text-primario underline-offset-2 hover:underline" onClick={() => setSeeBlanks(true)}>
                Ver dónde
              </button>
            </>
          ) : (
            passedText
          )
        }
        help={helpPanel(null)}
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
    if (aid) best = `Práctica · ${Math.round((tempo * timedResult.speed) / 100)} BPM`;
    else if (lessonMode) best = passedText;
    else if (!timedResult.isFullRun) best = `Tramo ${from}–${to} · ${Math.round((tempo * timedResult.speed) / 100)} BPM`;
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
        help={helpPanel(timedResult.span)}
        onRetry={() => void timed.start()}
        onClose={timed.dismiss}
        onPractice={lessonMode ? undefined : practiceSpan}
      />
    );
  }

  const shownSpan = aid?.span ?? span;
  const modeText = MODE_TEXT[mode];
  const counters: { label: string; value: ReactNode; className?: string }[] = timedMode
    ? [
        { label: 'A tiempo', value: live?.onTime ?? 0, className: 'text-ok' },
        { label: 'Tarde', value: live?.late ?? 0, className: 'text-tarde' },
        { label: 'Errores', value: (live?.wrong ?? 0) + (live?.extra ?? 0), className: 'text-error' },
        ...(timed.lastPass ? [{ label: `Pasada ${timed.lastPass.count}`, value: `${Math.round(timed.lastPass.precision * 100)}%` }] : []),
      ]
    : mode === 'espera'
      ? [
          { label: 'Correctas', value: wait.correct, className: 'text-ok' },
          { label: 'Errores', value: wait.errors, className: 'text-error' },
          { label: 'Duración', value: <Elapsed wait={wait} /> },
        ]
      : [];

  // Lo que se elige en Opciones: en espera, mano y tramo; en tiempo, también velocidad, repetir y metrónomo
  const options =
    mode === 'espera' && !lessonMode && score ? (
      <>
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
      </>
    ) : timedMode ? (
      <>
        {!lessonMode && (
          <>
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
      </>
    ) : null;

  const controls = timedMode ? (
    <div className="space-y-2">
      <Button onClick={timed.running ? timed.stop : () => void timed.start()} disabled={!score} className="w-full" data-sonido="no">
        {timed.running ? '⏹ Detener' : '▶ Empezar'}
      </Button>
      {!lessonMode && (
        <BpmControl bpm={(tempo * speed) / 100} original={tempo} onChange={(bpm) => setSpeed(bpm === tempo ? 100 : (bpm / tempo) * 100)} disabled={timed.running} />
      )}
      {pianoStart && !timed.running && <p className="text-center text-sm text-texto-2">o toca la tecla más grave del piano</p>}
      <div className="flex h-8 items-center justify-center">
        <BeatLights perBar={perBar} click={timed.click} countIn={timed.phase === 'count-in'} />
      </div>
    </div>
  ) : memory ? (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={restart} disabled={wait.startedAt === null} aria-label="Volver al inicio">
        ⏮
      </Button>
      <Button variant="secondary" className="flex-1 px-2!" onClick={askHelp} disabled={!recalling || helping}>
        💡 No me acuerdo
      </Button>
    </div>
  ) : (
    <div className="grid grid-cols-3 gap-2">
      <Button variant="secondary" onClick={restart} disabled={cursor.atStart && wait.startedAt === null} aria-label="Volver al inicio">
        ⏮
      </Button>
      <Button variant="secondary" onClick={() => viewer.current?.previous()} disabled={cursor.atStart} aria-label="Nota anterior">
        ◀
      </Button>
      <Button variant="secondary" onClick={() => viewer.current?.next()} disabled={cursor.atEnd} aria-label="Nota siguiente">
        ▶
      </Button>
    </div>
  );

  const panel = expo ? overlay : seeBlanks ? null : (results ?? overlay);

  return (
    // Todo cabe en la ventana: el panel a la izquierda y la partitura o la cascada con el teclado en lo que sobra
    <div className="flex min-h-0 flex-1 flex-col gap-3 celular:gap-2">
      {stepByStepLink || aid ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          {header}
          <div className="flex flex-wrap items-center gap-2">
            {aid && <span className="text-sm text-tarde">Práctica: no cuenta para el paso</span>}
            {endAidButton}
            {!aid && stepByStepLink}
          </div>
        </div>
      ) : (
        header
      )}

      <div className="relative flex min-h-0 flex-1 gap-3 celular:gap-2 max-lg:flex-col acostado:flex-row!">
        {panelOpen ? (
          <aside className={`tarjeta shrink-0 lg:w-64 ${expo ? 'acostado:w-56' : 'celular:absolute! celular:inset-0 celular:z-40'}`} aria-label="Panel de práctica">
            <div className={`tarjeta-cuerpo flex h-full flex-col ${expo ? 'max-lg:max-h-56 acostado:max-h-none' : 'max-lg:max-h-56 celular:max-h-none'}`}>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
                <div className="flex items-center gap-2">
                  <MiniBit size="size-14" />
                  {/* El aviso se acomoda adentro y el panel no brinca según lo largo que sea */}
                  <p className="min-h-10 min-w-0 flex-1 font-datos text-base leading-snug" aria-live="polite">
                    {hint}
                  </p>
                  {!expo && (
                    <button
                      type="button"
                      onClick={() => setPanelOpen(false)}
                      className="self-start rounded px-1 text-texto-2 hover:text-texto max-lg:hidden celular:block celular:size-11 celular:text-xl"
                      aria-label="Plegar el panel"
                      title="Plegar el panel"
                    >
                      {phone ? '✕' : '«'}
                    </button>
                  )}
                </div>

                {lockedMode ? (
                  <div>
                    <p className="etiqueta mb-1.5">Modo</p>
                    <p className="font-datos text-sm text-acento">
                      {/* En espera no hay tempo que seguir: la partitura espera cada nota */}
                      {lockedMode === 'espera' ? MODE_TEXT.espera.name : `${MODE_TEXT.tiempo.name} · ${Math.round((tempo * speed) / 100)} BPM`}
                      {shownSpan && ` · compases ${shownSpan.from === shownSpan.to ? shownSpan.from : `${shownSpan.from}–${shownSpan.to}`}`}
                    </p>
                    {entryMeasure !== undefined && <p className="mt-1 text-sm text-texto-2">Entras desde el compás {entryMeasure}, que ya te sabes: ahí no se califica.</p>}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Toggle
                      label="Modo"
                      value={mode}
                      options={(['espera', 'tiempo', 'ver'] as PracticeMode[]).map((value) => ({ value, text: MODE_TEXT[value].name }))}
                      onChange={(value) => {
                        setMode(value);
                        restart();
                      }}
                    />
                    <p className="text-sm text-texto-2">{modeText.detail}</p>
                  </div>
                )}

                {!lessonMode && !expo && mode !== 'ver' && (
                  <Check
                    label="De memoria (sin ver)"
                    checked={memoryOn}
                    onChange={(value) => {
                      setMemoryOn(value);
                      restart();
                    }}
                    disabled={timed.running}
                  />
                )}

                {!expo && controls}
                {expo && timedMode && (
                  <div className="flex h-8 items-center justify-center">
                    <BeatLights perBar={perBar} click={timed.click} countIn={timed.phase === 'count-in'} />
                  </div>
                )}

                {counters.length > 0 && (
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-2 font-datos">
                    {counters.map((counter) => (
                      <div key={counter.label}>
                        <dt className="etiqueta whitespace-nowrap">{counter.label}</dt>
                        <dd className={`text-xl ${counter.className ?? ''}`}>{counter.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {!expo && <div className="flex items-center justify-between gap-2">
                  <span className="etiqueta">Tamaño</span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      className="px-3! py-1!"
                      onClick={() => setZoom(zoom - PRACTICE_ZOOM.step)}
                      disabled={zoom <= PRACTICE_ZOOM.min}
                      aria-label="Notas más chicas"
                    >
                      −
                    </Button>
                    <span className="w-11 text-center font-datos text-sm">{Math.round(zoom * 100)} %</span>
                    <Button
                      variant="secondary"
                      className="px-3! py-1!"
                      onClick={() => setZoom(zoom + PRACTICE_ZOOM.step)}
                      disabled={zoom >= PRACTICE_ZOOM.max}
                      aria-label="Notas más grandes"
                    >
                      +
                    </Button>
                  </div>
                </div>}

                {!expo && <Picker label="Vista" value={view} options={VIEWS} onChange={setView} />}

                {options && !expo && (
                  <details className="group">
                    <summary className="etiqueta cursor-pointer list-none">
                      <span className="inline-block transition group-open:rotate-90">▸</span> Opciones
                    </summary>
                    <div className="mt-3 space-y-2.5">{options}</div>
                  </details>
                )}
              </div>
            </div>
          </aside>
        ) : (
          // Plegado: una tira delgada con lo indispensable; el teclado y las notas se quedan con todo el ancho
          <aside className="tarjeta shrink-0 lg:w-14 acostado:w-16" aria-label="Panel de práctica plegado">
            <div className="tarjeta-cuerpo flex h-full flex-col items-center gap-3 py-3 max-lg:flex-row max-lg:px-3 celular:py-1.5 acostado:flex-col! acostado:px-1! acostado:overflow-hidden">
              <button type="button" onClick={() => setPanelOpen(true)} className="rounded px-1 text-texto-2 hover:text-texto celular:size-10 celular:text-xl" aria-label="Abrir el panel" title="Abrir el panel">
                {phone ? '☰' : '»'}
              </button>
              {timedMode ? (
                <Button
                  onClick={timed.running ? timed.stop : () => void timed.start()}
                  disabled={!score}
                  className="px-2!"
                  aria-label={timed.running ? 'Detener' : 'Empezar'}
                  data-sonido="no"
                >
                  {timed.running ? '⏹' : '▶'}
                </Button>
              ) : (
                <>
                  <Button variant="secondary" className="px-2!" onClick={restart} aria-label="Volver al inicio">
                    ⏮
                  </Button>
                  {memory ? (
                    <Button variant="secondary" className="px-2!" onClick={askHelp} disabled={!recalling || helping} aria-label="No me acuerdo">
                      💡
                    </Button>
                  ) : (
                    <Button variant="secondary" className="px-2!" onClick={() => viewer.current?.next()} disabled={cursor.atEnd} aria-label="Nota siguiente">
                      ▶
                    </Button>
                  )}
                </>
              )}
              <p className="text-center font-datos text-sm text-acento [writing-mode:vertical-rl] max-lg:[writing-mode:initial]" aria-live="polite">
                {phone && upright ? hint : expectedNames}
              </p>
            </div>
          </aside>
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <section className="tarjeta min-h-32 flex-1">
            <div className="tarjeta-cuerpo">
              {/* En la cascada la partitura sigue montada: su cursor es el que lleva la práctica */}
              <div className={`absolute inset-x-0 bottom-0 overflow-y-auto px-4 py-2 celular:px-1 ${memory ? 'top-12' : 'top-0'} ${paper ? 'papel' : ''} ${cascade ? 'invisible' : ''}`} aria-hidden={cascade || undefined}>
                <ScoreViewer ref={viewer} source={scoreSource(entry)} onCursorChange={setCursor} paper={paper} zoom={(phone ? PHONE_SCORE_ZOOM : SCORE_ZOOM) * zoom} known={knownIndex} fog={fog} />
              </div>

              {cascade && score && (
                <div className={`absolute inset-x-0 bottom-0 ${memory ? 'top-12' : 'top-0'}`}>
                  <Cascade
                    score={score}
                    cursorBeat={cursor.beat}
                    beatNow={timed.beatNow}
                    keyboard={keyboard}
                    range={range}
                    hands={mode === 'ver' ? 'both' : activeHands}
                    verdicts={verdicts}
                    lead={lead}
                    visible={visible}
                    startHere={memory && memoryPhase === 'antes'}
                  />
                </div>
              )}

              {memory && score && (
                <MemoryBar measures={spanNumbers} current={currentMeasure} blanks={blanks} phase={memoryPhase} pulse={timedMode} />
              )}

              {seeBlanks && (
                <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center">
                  <Button onClick={() => setSeeBlanks(false)}>Volver al resultado</Button>
                </div>
              )}

              {panel && (
                <div className="absolute inset-0 z-10 flex items-start justify-center overflow-y-auto bg-fondo/70 p-4 backdrop-blur-sm">{panel}</div>
              )}
            </div>
          </section>

          <div ref={keyboard} className="shrink-0">
            <LiveKeyboard compact range={range} beams={!cascade} expected={shownKeys} wrong={wrongKey !== null ? [wrongKey] : []} />
          </div>
        </div>
      </div>
    </div>
  );
}
