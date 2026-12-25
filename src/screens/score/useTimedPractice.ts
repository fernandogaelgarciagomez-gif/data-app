// Modo tiempo (docs/modulos/03-practica.md): conteo previo, metrónomo, cursor que avanza solo,
// la otra mano la toca la app y al final se califica con el motor de src/practice/grader.ts.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { atAudioTime, scheduleAt, setClickVolume, startClock, stopClock } from '../../audio/clock';
import { playNote } from '../../audio/output';
import { midiBus } from '../../midi/bus';
import { gradePerformance, windowsFor, type GradeResult, type PlayedNote } from '../../practice/grader';
import { clicksPerBar, isCompound, meterFrom } from '../../practice/metronome';
import { createTakeRecorder, idealTake, takeNoteOff, takeNoteOn, type TakeNote, type TakeRecorder } from '../../practice/playback';
import { measureMap, nextSpeed, planRun, weakestSpan, type Hands, type MeasureScore, type RunPlan } from '../../practice/session';
import type { ScoreViewerHandle } from '../../score/ScoreViewer';
import type { ParsedScore } from '../../score/timeline';
import { recordAttempt, toastError } from '../../progress/progress';
import { useMidiStore } from '../../state/midiStore';
import { useSettingsStore } from '../../state/settingsStore';

export type TimedPhase = 'idle' | 'count-in' | 'playing' | 'done';

export type TimedOptions = {
  scoreId: string;
  score: ParsedScore | null;
  /** Tempo original de la partitura (negras por minuto). */
  tempo: number;
  /** El tempo es el de la pieza; una lección puede pedirla más despacio. */
  fullTempo: boolean;
  speed: number;
  hands: Hands;
  from: number;
  to: number;
  /** Desde qué compás se califica, si antes hay uno de entrada. */
  newFrom?: number;
  repeat: boolean;
  autoSpeed: boolean;
  clickOn: boolean;
  onSpeedChange: (speed: number) => void;
  onWrong: (midi: number) => void;
  /** Para guardar el intento: si es una canción y de qué lección viene. */
  cancion: boolean;
  leccionId?: string;
  /** Precisión mínima (%) para aprobar el paso de una lección. */
  minimo: number;
  onResult?: (outcome: PracticeOutcome) => void;
};

export type PracticeOutcome = {
  precision: number;
  stars: number;
  passed: boolean;
  /** Se tocó algo, aunque nada haya caído a tiempo. */
  played: boolean;
};

export type TimedResult = {
  grade: GradeResult;
  map: MeasureScore[];
  span: { from: number; to: number } | null;
  /** Récord anterior de la partitura completa (solo si esta pasada fue la partitura completa con ambas manos). */
  previousBest?: number;
  isFullRun: boolean;
  speed: number;
  /** Para escuchar la pasada: lo que tocó el alumno y cómo va la partitura a ese tempo. */
  take: { mine: TakeNote[]; ideal: TakeNote[] };
};

type Run = {
  plan: RunPlan;
  bpm: number;
  startPerf: number;
  played: PlayedNote[];
  recorder: TakeRecorder;
  level: ReturnType<typeof useSettingsStore.getState>['level'];
  latencyMs: number;
  speed: number;
  isFullRun: boolean;
};

// El cursor llega a cada nota un poco antes de su tiempo, para que se vea qué sigue.
const CURSOR_LEAD_BEATS = 0.25;
const REPEAT_PAUSE_MS = 700;

export function useTimedPractice(options: TimedOptions, viewer: RefObject<ScoreViewerHandle | null>) {
  const [phase, setPhase] = useState<TimedPhase>('idle');
  const [click, setClick] = useState<number | null>(null);
  const [live, setLive] = useState<GradeResult | null>(null);
  const [result, setResult] = useState<TimedResult | null>(null);
  const [lastPass, setLastPass] = useState<{ count: number; precision: number } | null>(null);
  const [plan, setPlan] = useState<RunPlan | null>(null);

  const latest = useRef(options);
  latest.current = options;
  const run = useRef<Run | null>(null);
  const frame = useRef(0);
  const repeatTimer = useRef(0);
  const sounding = useRef(new Set<number>());
  // Hay una pasada en curso, contando el arranque del reloj y la pausa entre repeticiones
  const busy = useRef(false);

  const silenceAccompaniment = () => {
    for (const midi of sounding.current) playNote(midi, 0, false);
    sounding.current.clear();
  };

  const halt = () => {
    stopClock();
    cancelAnimationFrame(frame.current);
    window.clearTimeout(repeatTimer.current);
    silenceAccompaniment();
    run.current = null;
    setClick(null);
  };

  const grade = (current: Run) =>
    gradePerformance(current.plan.expected, current.played, {
      bpm: current.bpm,
      startMs: current.startPerf,
      level: current.level,
      latencyMs: current.latencyMs,
      fromBeat: current.plan.leadBeats,
    });

  const start = useCallback(async () => {
    const opts = latest.current;
    if (!opts.score) return;
    halt();
    busy.current = true;
    setResult(null);
    setLive(null);

    const settings = useSettingsStore.getState();
    const runPlan = planRun(opts.score.notes, opts.score.measures, { from: opts.from, to: opts.to, hands: opts.hands, newFrom: opts.newFrom });
    const bpm = (opts.tempo * opts.speed) / 100;
    const meter = meterFrom(opts.score.timeSignature.beats, opts.score.timeSignature.beatType);
    const perBar = clicksPerBar(meter);
    const beatsPerClick = isCompound(meter) ? 1.5 : 4 / opts.score.timeSignature.beatType;
    const countInBeats = settings.countInBars * perBar * beatsPerClick;
    const secondsPerBeat = 60 / bpm;

    setPlan(runPlan);
    setPhase(countInBeats > 0 ? 'count-in' : 'playing');
    viewer.current?.seek(runPlan.offsetBeats);
    setClickVolume(settings.metronome.volume);

    const clock = await startClock({ bpm: bpm / beatsPerClick, clicksPerBar: perBar, onClick: setClick, muted: !opts.clickOn });
    // Se detuvo o se volvió a empezar mientras arrancaba: de eso se encarga quien lo detuvo
    if (clock.cancelled) return;
    const isFullRun =
      opts.hands === 'both' && runPlan.leadBeats === 0 && runPlan.measures.length === opts.score.measures.length;
    const current: Run = {
      plan: runPlan,
      bpm,
      startPerf: clock.startPerf + countInBeats * secondsPerBeat * 1000,
      played: [],
      recorder: createTakeRecorder(),
      level: settings.level,
      latencyMs: settings.latencyMs,
      speed: opts.speed,
      isFullRun,
    };
    run.current = current;

    const at = (beats: number) => (countInBeats + beats) * secondsPerBeat;
    scheduleAt(at(0), (time) => atAudioTime(time, () => run.current === current && setPhase('playing')));
    for (const note of runPlan.accompaniment) {
      scheduleAt(at(note.startBeats), (time) =>
        atAudioTime(time, () => {
          sounding.current.add(note.midi);
          playNote(note.midi, 72, true);
        }),
      );
      scheduleAt(Math.max(at(note.startBeats), at(note.startBeats + note.durationBeats) - 0.03), (time) =>
        atAudioTime(time, () => {
          sounding.current.delete(note.midi);
          playNote(note.midi, 0, false);
        }),
      );
    }
    // Termina cuando pasa la ventana de la última nota.
    const tail = windowsFor(current.level, bpm).late / 1000 + 0.15;
    scheduleAt(at(runPlan.lengthBeats) + tail, (time) => atAudioTime(time, () => run.current === current && finish(current)));

    const follow = () => {
      if (run.current !== current) return;
      const beat = (performance.now() - current.startPerf) / (secondsPerBeat * 1000);
      viewer.current?.seek(runPlan.offsetBeats + Math.max(0, beat + CURSOR_LEAD_BEATS));
      frame.current = requestAnimationFrame(follow);
    };
    frame.current = requestAnimationFrame(follow);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- lee todo de refs, y `finish` solo se llama después, con los valores de ese momento
  }, []);

  const finish = (current: Run) => {
    const opts = latest.current;
    halt();
    const final = grade(current);
    setLive(final);

    if (opts.repeat) {
      setLastPass((previous) => ({ count: (previous?.count ?? 0) + 1, precision: final.precision }));
      if (opts.autoSpeed) opts.onSpeedChange(nextSpeed(current.speed, final.precision));
      setPhase('count-in');
      repeatTimer.current = window.setTimeout(() => void start(), REPEAT_PAUSE_MS);
      return;
    }

    const { offsetBeats, leadBeats } = current.plan;
    const map = measureMap(final, current.plan.measures.filter((measure) => measure.startBeats >= offsetBeats + leadBeats - 1e-6));
    const show = (previousBest?: number) =>
      setResult({
        grade: final,
        map,
        span: weakestSpan(map),
        previousBest,
        isFullRun: current.isFullRun,
        speed: current.speed,
        take: { mine: current.recorder.notes, ideal: idealTake(current.plan.expected, current.bpm) },
      });
    recordAttempt({
      partituraId: opts.scoreId,
      leccionId: opts.leccionId,
      bpm: current.bpm,
      modo: 'tiempo',
      manos: opts.hands,
      // Solo cuenta como la pieza completa si fue entera, con ambas manos y al tempo original
      completa: current.isFullRun && current.speed === 100 && opts.fullTempo,
      cancion: opts.cancion,
      precision: final.precision,
      estrellas: final.stars,
      conteos: { ok: final.counts.onTime, tarde: final.counts.late, error: final.counts.wrong, omitida: final.counts.missed, extra: final.counts.extra },
      compases: map.map((measure) => measure.score),
      numeros: map.map((measure) => measure.number),
    }).then(show, (error: unknown) => {
      toastError('No se pudo guardar este intento.')(error);
      show();
    });
    busy.current = false;
    opts.onResult?.({ precision: final.precision, stars: final.stars, passed: final.precision * 100 >= opts.minimo, played: current.played.length > 0 });
    setPhase('done');
  };

  const stop = useCallback(() => {
    halt();
    busy.current = false;
    setPhase('idle');
    setLastPass(null);
  }, []);

  const dismiss = useCallback(() => {
    setResult(null);
    setPhase('idle');
  }, []);

  // Cada nota tocada se califica al momento, para los contadores y la tecla roja.
  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const current = run.current;
        if (!current) return;
        current.played.push({ midi: event.midi, t: event.t });
        takeNoteOn(current.recorder, event.midi, event.velocity, event.t - current.latencyMs - current.startPerf);
        const graded = grade(current);
        setLive(graded);
        const t = event.t - current.latencyMs;
        const hit = graded.notes.some((note) => note.tPlayed === t && (note.verdict === 'on-time' || note.verdict === 'late'));
        if (!hit) latest.current.onWrong(event.midi);
      }),
    [],
  );

  // Al soltar la tecla se sabe cuánto duró la nota, para poder escuchar la pasada después
  useEffect(
    () =>
      midiBus.on('noteOff', (event) => {
        const current = run.current;
        if (current) takeNoteOff(current.recorder, event.midi, event.t - current.latencyMs - current.startPerf);
      }),
    [],
  );

  // Si el teclado se desconecta a media pasada, se detiene: no se califica como si el alumno hubiera dejado de tocar.
  // El aviso lo da KeyboardLostBanner.
  useEffect(
    () =>
      useMidiStore.subscribe((state, previous) => {
        if (previous.status === 'connected' && state.status !== 'connected' && busy.current) stop();
      }),
    [stop],
  );

  useEffect(() => halt, []);

  /** Notas que toca el alumno en una posición del cursor (para iluminar el teclado). */
  const expectedAt = useCallback(
    (beat: number) => (plan ? plan.expected.filter((note) => Math.abs(note.startBeats + plan.offsetBeats - beat) < 1e-6).map((note) => note.midi) : []),
    [plan],
  );

  /** Dónde va la música ahora, en negras de la partitura (negativo durante el conteo); null si no está corriendo. */
  const beatNow = useCallback(() => {
    const current = run.current;
    return current ? current.plan.offsetBeats + ((performance.now() - current.startPerf) * current.bpm) / 60000 : null;
  }, []);

  const running = phase === 'count-in' || phase === 'playing';
  return { phase, running, click, live, result, lastPass, start, stop, dismiss, expectedAt, beatNow };
}
