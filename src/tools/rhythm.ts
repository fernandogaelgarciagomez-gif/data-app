// Lectura de ritmo de la pestaña Herramientas (docs/modulos/08-herramientas.md, "Lee el compás"): la app escribe
// un ritmo, el alumno lo toca en cualquier tecla con el metrónomo y cada golpe se califica. Sin pantalla, para poder probarlo.

export type RhythmLevel = 1 | 2 | 3;

/** Una figura del ritmo: cuántos tiempos dura y si es silencio. `figure` es la de VexFlow: w, h, h., q, 8. */
export type RhythmCell = { figure: 'w' | 'h' | 'h.' | 'q' | '8'; beats: number; rest: boolean };

/** Tiempos por compás: todos los ritmos van en 4/4. */
export const RHYTHM_BEATS = 4;
/** Compases de cada ritmo. */
export const RHYTHM_BARS = 2;
/** Compases de conteo antes de empezar. */
export const RHYTHM_COUNT_IN_BARS = 1;
export const RHYTHM_TEMPOS = [60, 72, 84, 96];

const NOTE = {
  w: { figure: 'w', beats: 4, rest: false },
  hDot: { figure: 'h.', beats: 3, rest: false },
  h: { figure: 'h', beats: 2, rest: false },
  q: { figure: 'q', beats: 1, rest: false },
  eighth: { figure: '8', beats: 0.5, rest: false },
  qRest: { figure: 'q', beats: 1, rest: true },
} as const satisfies Record<string, RhythmCell>;

/** Un grupo que ocupa tiempos enteros: las corcheas siempre van de dos en dos, empezando en el tiempo. */
type Group = { cells: RhythmCell[]; beats: number };
const group = (...cells: RhythmCell[]): Group => ({ cells, beats: cells.reduce((sum, cell) => sum + cell.beats, 0) });

/** Qué figuras salen en cada nivel. Las negras van repetidas para que sean las más comunes. */
const LEVEL_GROUPS: Record<RhythmLevel, Group[]> = {
  1: [group(NOTE.q), group(NOTE.q), group(NOTE.h), group(NOTE.w)],
  2: [group(NOTE.q), group(NOTE.q), group(NOTE.h), group(NOTE.eighth, NOTE.eighth), group(NOTE.eighth, NOTE.eighth), group(NOTE.hDot)],
  3: [group(NOTE.q), group(NOTE.q), group(NOTE.h), group(NOTE.eighth, NOTE.eighth), group(NOTE.eighth, NOTE.eighth), group(NOTE.hDot), group(NOTE.qRest)],
};

export const RHYTHM_LEVEL_TEXT: Record<RhythmLevel, string> = {
  1: 'Negras, blancas y redondas',
  2: 'Con corcheas y blanca con puntillo',
  3: 'Con silencios de negra',
};

function makeBar(level: RhythmLevel, random: () => number): RhythmCell[] {
  const cells: RhythmCell[] = [];
  let left = RHYTHM_BEATS;
  while (left > 0) {
    // Un compás no empieza con silencio: el primer golpe siempre cae con el acento del metrónomo
    const fits = LEVEL_GROUPS[level].filter((item) => item.beats <= left && !(cells.length === 0 && item.cells[0].rest));
    const pick = fits[Math.floor(random() * fits.length)];
    cells.push(...pick.cells);
    left -= pick.beats;
  }
  return cells;
}

const sameBar = (a: RhythmCell[], b: RhythmCell[]) => a.length === b.length && a.every((cell, i) => cell === b[i]);

/** Un ritmo nuevo, compás por compás. Dos compases seguidos no salen iguales (se intenta unas veces y, si no hay de otra, se acepta). */
export function makeRhythm(level: RhythmLevel, bars = RHYTHM_BARS, random: () => number = Math.random): RhythmCell[][] {
  const rhythm: RhythmCell[][] = [];
  while (rhythm.length < bars) {
    const previous = rhythm[rhythm.length - 1];
    let bar = makeBar(level, random);
    if (previous !== undefined) {
      for (let tries = 0; tries < 8 && sameBar(previous, bar); tries++) bar = makeBar(level, random);
    }
    rhythm.push(bar);
  }
  return rhythm;
}

/** En qué tiempo cae cada golpe (los silencios no se tocan), contando desde el primer tiempo del primer compás. */
export function rhythmOnsets(rhythm: RhythmCell[][]): number[] {
  const onsets: number[] = [];
  let beat = 0;
  for (const bar of rhythm) {
    for (const cell of bar) {
      if (!cell.rest) onsets.push(beat);
      beat += cell.beats;
    }
  }
  return onsets;
}

/** Un compás como lo dibuja el pentagrama de las lecciones: todas las notas en la línea de en medio. */
export function rhythmStaffNotes(bar: RhythmCell[]): string[] {
  return bar.map((cell) => `${cell.rest ? 'r' : 'B4'}/${cell.figure}`);
}

export type RhythmVerdict = 'on-time' | 'early' | 'late' | 'missed';

export type RhythmHit = {
  /** Cuándo debía caer el golpe, en ms desde el primer tiempo. */
  time: number;
  verdict: RhythmVerdict;
  /** Diferencia tocado − esperado en ms (negativo = adelantado); sin valor si no se tocó. */
  deltaMs?: number;
};

export type RhythmGrade = {
  hits: RhythmHit[];
  /** Golpes que no correspondían a ninguna nota: de más, o en un silencio. */
  extra: number;
  /** 0–1: un golpe a tiempo vale 1, adelantado o atrasado vale medio, y cada golpe de más cuenta como una nota fallada. */
  precision: number;
};

/**
 * Califica los golpes contra el ritmo. `taps` y `expected` van en ms desde el primer tiempo del primer compás.
 * Cada nota se queda con el golpe más cercano que nadie más haya usado, dentro de la ventana `late`.
 */
export function gradeRhythm(expected: number[], taps: number[], windows: { onTime: number; late: number }): RhythmGrade {
  const used = new Set<number>();
  const hits: RhythmHit[] = expected.map((time, i) => {
    // La ventana no alcanza a la nota de al lado: en corcheas rápidas, un golpe no puede valer para dos notas
    const gap = Math.min(time - (expected[i - 1] ?? -Infinity), (expected[i + 1] ?? Infinity) - time);
    const late = Math.min(windows.late, gap / 2);
    const onTime = Math.min(windows.onTime, gap / 3);
    let best = -1;
    taps.forEach((tap, index) => {
      if (used.has(index) || Math.abs(tap - time) > late) return;
      if (best < 0 || Math.abs(tap - time) < Math.abs(taps[best] - time)) best = index;
    });
    if (best < 0) return { time, verdict: 'missed' };
    used.add(best);
    const deltaMs = taps[best] - time;
    const verdict: RhythmVerdict = Math.abs(deltaMs) <= onTime ? 'on-time' : deltaMs < 0 ? 'early' : 'late';
    return { time, verdict, deltaMs };
  });
  const extra = taps.length - used.size;
  const points = hits.reduce((sum, hit) => sum + (hit.verdict === 'on-time' ? 1 : hit.verdict === 'missed' ? 0 : 0.5), 0);
  const total = expected.length + extra;
  return { hits, extra, precision: total === 0 ? 0 : points / total };
}
