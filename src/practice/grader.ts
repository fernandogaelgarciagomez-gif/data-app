// Motor de calificación del modo tiempo (docs/modulos/03-practica.md).
import type { ExpectedNote } from '../score/timeline';

export type Level = 'beginner' | 'intermediate' | 'advanced';

/** Ventanas en ms: a tiempo y fuera de tiempo (más allá, la nota no cuenta). */
export const WINDOWS: Record<Level, { onTime: number; late: number }> = {
  beginner: { onTime: 100, late: 250 },
  intermediate: { onTime: 70, late: 150 },
  advanced: { onTime: 40, late: 100 },
};

/** Dispersión máxima entre las notas de un acorde para que cuente como tocado junto. */
export const CHORD_SPREAD_MS = 80;

export type Verdict = 'on-time' | 'late' | 'wrong' | 'missed';

export type PlayedNote = { midi: number; t: number };

export type GradedNote = ExpectedNote & {
  tExpected: number;
  verdict: Verdict;
  tPlayed?: number;
  /** Diferencia tocado − esperado en ms (negativo = adelantado). */
  deltaMs?: number;
  /** Para "wrong": la nota que se tocó en su lugar. */
  playedMidi?: number;
};

export type GradeResult = {
  notes: GradedNote[];
  extras: PlayedNote[];
  counts: { onTime: number; late: number; wrong: number; missed: number; extra: number };
  /** 0–1 */
  precision: number;
  stars: 0 | 1 | 2 | 3;
  passed: boolean;
};

export type GradeOptions = {
  bpm: number;
  /** Momento (ms, mismo reloj que las notas tocadas) del tiempo 0 de la partitura. */
  startMs: number;
  level?: Level;
  /** Latencia calibrada: se resta a cada nota tocada. */
  latencyMs?: number;
  /** Desde dónde se califica, en negras: lo anterior (la entrada) se marca nota por nota, pero no cuenta. */
  fromBeat?: number;
};

/** A menos de 60 BPM las ventanas crecen en proporción, hasta ×1.5. */
export function windowsFor(level: Level, bpm: number): { onTime: number; late: number } {
  const scale = bpm < 60 ? Math.min(1.5, 60 / bpm) : 1;
  const base = WINDOWS[level];
  return { onTime: base.onTime * scale, late: base.late * scale };
}

export function expectedTime(note: ExpectedNote, bpm: number, startMs: number): number {
  return startMs + note.startBeats * (60000 / bpm);
}

export function starsFor(precision: number): 0 | 1 | 2 | 3 {
  if (precision >= 0.95) return 3;
  if (precision >= 0.8) return 2;
  if (precision >= 0.6) return 1;
  return 0;
}

/** Califica una ejecución completa contra la partitura. */
export function gradePerformance(expected: ExpectedNote[], played: PlayedNote[], options: GradeOptions): GradeResult {
  const { bpm, startMs, level = 'beginner', latencyMs = 0, fromBeat = 0 } = options;
  const windows = windowsFor(level, bpm);
  const notes: (GradedNote & { verdict: Verdict | undefined })[] = expected.map((note) => ({
    ...note,
    tExpected: expectedTime(note, bpm, startMs),
    verdict: undefined as unknown as Verdict,
  }));
  const extras: PlayedNote[] = [];
  const wrongSources = new Map<GradedNote, PlayedNote>();

  const nearest = (candidates: typeof notes, t: number) =>
    candidates.reduce<(typeof notes)[number] | undefined>(
      (best, note) => (!best || Math.abs(note.tExpected - t) < Math.abs(best.tExpected - t) ? note : best),
      undefined,
    );

  for (const play of [...played].sort((a, b) => a.t - b.t)) {
    const t = play.t - latencyMs;
    const inWindow = (note: (typeof notes)[number]) => Math.abs(t - note.tExpected) <= windows.late;

    // 1. La misma nota, todavía sin calificar (o marcada como equivocada), dentro de la ventana.
    const match = nearest(notes.filter((note) => (note.verdict === undefined || note.verdict === 'wrong') && note.midi === play.midi && inWindow(note)), t);
    if (match) {
      if (match.verdict === 'wrong') {
        // Se corrigió a tiempo: la nota equivocada pasa a contar como extra.
        extras.push(wrongSources.get(match)!);
        delete match.playedMidi;
      }
      const delta = t - match.tExpected;
      match.verdict = Math.abs(delta) <= windows.onTime ? 'on-time' : 'late';
      match.tPlayed = t;
      match.deltaMs = delta;
      continue;
    }

    // 2. Otra nota en la ventana de una nota esperada sin calificar: nota equivocada.
    const victim = nearest(notes.filter((note) => note.verdict === undefined && inWindow(note)), t);
    if (victim) {
      victim.verdict = 'wrong';
      victim.playedMidi = play.midi;
      victim.tPlayed = t;
      wrongSources.set(victim, play);
      continue;
    }

    // 3. Sin pareja: nota extra.
    extras.push(play);
  }

  for (const note of notes) note.verdict ??= 'missed';

  // Acordes: si todas sus notas llegaron pero muy separadas entre sí, se califican como fuera de tiempo.
  const chords = new Map<string, GradedNote[]>();
  for (const note of notes) if (note.chordId) chords.set(note.chordId, [...(chords.get(note.chordId) ?? []), note]);
  for (const group of chords.values()) {
    if (!group.every((note) => note.verdict === 'on-time' || note.verdict === 'late')) continue;
    const times = group.map((note) => note.tPlayed!);
    if (Math.max(...times) - Math.min(...times) > CHORD_SPREAD_MS) {
      for (const note of group) if (note.verdict === 'on-time') note.verdict = 'late';
    }
  }

  // La entrada no cuenta: ni sus notas ni las de más que se tocaron en ella
  const own = fromBeat > 0 ? notes.filter((note) => note.startBeats >= fromBeat - 1e-6) : notes;
  const ownExtras = fromBeat > 0 ? extras.filter((play) => play.t - latencyMs >= startMs + fromBeat * (60000 / bpm)) : extras;

  const counts = {
    onTime: own.filter((note) => note.verdict === 'on-time').length,
    late: own.filter((note) => note.verdict === 'late').length,
    wrong: own.filter((note) => note.verdict === 'wrong').length,
    missed: own.filter((note) => note.verdict === 'missed').length,
    extra: ownExtras.length,
  };
  // Precisión = (a tiempo + fuera de tiempo × 0.5 − extras × 0.25) / notas esperadas, mínimo 0.
  const precision =
    own.length === 0 ? 1 : Math.max(0, (counts.onTime + counts.late * 0.5 - counts.extra * 0.25) / own.length);
  const stars = starsFor(precision);
  return { notes, extras, counts, precision, stars, passed: precision >= 0.8 };
}
