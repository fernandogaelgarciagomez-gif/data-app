// Una pasada de práctica en modo tiempo: qué tramo y qué mano se califican, y qué hacer con el resultado
// (docs/modulos/03-practica.md, "Herramientas" y "Pantalla de resultados").
import type { ExpectedNote, Hand, Measure } from '../score/timeline';
import type { GradeResult } from './grader';

export type Hands = 'both' | Hand;

/** Velocidades que usan las actividades del modo exposición, en % del tempo original. */
export const SPEEDS = Array.from({ length: 15 }, (_, i) => 50 + i * 5);

/** Pulsos por minuto que se pueden elegir con el metrónomo. */
export const BPM_RANGE = { min: 30, max: 240 };

/** Los BPM escritos, dentro de lo que se puede tocar; null si no es un número. */
export function parseBpm(value: string): number | null {
  const bpm = Math.round(Number(value));
  return value.trim() === '' || !Number.isFinite(bpm) ? null : Math.min(BPM_RANGE.max, Math.max(BPM_RANGE.min, bpm));
}

/** Velocidad que propone la sugerencia de los resultados. */
export const SUGGESTED_SPEED = 70;

/** Con "subir sola", una pasada con esta precisión sube la velocidad 5 %. */
export const AUTO_SPEED_PRECISION = 0.9;

export type RunPlan = {
  /** Notas que califica la app, con el tiempo contado desde el inicio del tramo. */
  expected: ExpectedNote[];
  /** Notas de la otra mano, que toca la app (mismo reloj que `expected`). */
  accompaniment: ExpectedNote[];
  /** Dónde empieza el tramo en la partitura, en negras. */
  offsetBeats: number;
  lengthBeats: number;
  /** Cuánto dura la entrada: el compás anterior, ya aprendido, que se toca pero no se califica. 0 si no hay. */
  leadBeats: number;
  measures: Measure[];
};

const EPSILON = 1e-6;

/** Manos que aparecen en la partitura. */
export function handsIn(notes: ExpectedNote[]): Set<Hand> {
  return new Set(notes.map((note) => note.hand));
}

/**
 * Compases que suenan en el tramo `low`–`high`, en el orden de la partitura con las repeticiones desenrolladas.
 * Con repeticiones un compás suena varias veces: se toma la primera vez que el tramo suena seguido de principio
 * a fin, sin pasar por compases de fuera. Si nunca suena seguido, va desde la primera vez de `low` hasta la última de `high`.
 */
function spanMeasures(measures: Measure[], low: number, high: number): Measure[] {
  const inside = (measure: Measure) => measure.number >= low && measure.number <= high;
  for (let start = 0; start < measures.length; start++) {
    if (measures[start].number !== low) continue;
    let end = start;
    while (end + 1 < measures.length && inside(measures[end + 1])) end++;
    const block = measures.slice(start, end + 1);
    const last = block.map((measure) => measure.number).lastIndexOf(high);
    if (last >= 0) return block.slice(0, last + 1);
  }
  const first = measures.findIndex(inside);
  const last = measures.length - 1 - [...measures].reverse().findIndex(inside);
  return first >= 0 ? measures.slice(first, last + 1).filter(inside) : [];
}

/**
 * Arma una pasada: los compases `from`–`to` (incluidos) y la mano elegida.
 * En una partitura de una sola mano la elección no aplica: un pentagrama solo se lee como mano derecha aunque
 * esté en clave de Fa, y pedir la izquierda dejaba la pasada sin notas que calificar (y la app tocaba todo).
 * Con `newFrom`, lo que suena antes de ese compás es la entrada.
 */
export function planRun(notes: ExpectedNote[], measures: Measure[], options: { from: number; to: number; hands: Hands; newFrom?: number }): RunPlan {
  const { from, to, newFrom = from } = options;
  const hands = handsIn(notes).size > 1 ? options.hands : 'both';
  const range = spanMeasures(measures, Math.min(from, to), Math.max(from, to));
  const chosen = range.length > 0 ? range : measures;
  const first = chosen[0];
  const last = chosen[chosen.length - 1];
  const offsetBeats = first ? first.startBeats : 0;
  const firstNew = newFrom > from ? chosen.find((measure) => measure.number >= newFrom) : undefined;
  const end = last ? last.startBeats + last.beats : Math.max(0, ...notes.map((note) => note.startBeats + note.durationBeats));

  const inRange = notes.filter((note) => note.startBeats >= offsetBeats - EPSILON && note.startBeats < end - EPSILON);
  const shift = (note: ExpectedNote): ExpectedNote => ({ ...note, startBeats: note.startBeats - offsetBeats });
  return {
    expected: inRange.filter((note) => hands === 'both' || note.hand === hands).map(shift),
    accompaniment: hands === 'both' ? [] : inRange.filter((note) => note.hand !== hands).map(shift),
    offsetBeats,
    lengthBeats: end - offsetBeats,
    leadBeats: firstNew ? firstNew.startBeats - offsetBeats : 0,
    measures: chosen,
  };
}

export type MeasureScore = {
  number: number;
  /** Notas que se calificaron en el compás. */
  notes: number;
  /** 0–1: (a tiempo + fuera de tiempo × 0.5) / notas; null si el compás no tiene notas que tocar. */
  score: number | null;
};

/** Mapa de compases para la pantalla de resultados. */
export function measureMap(result: GradeResult, measures: Measure[]): MeasureScore[] {
  // Con repeticiones un compás suena varias veces: se muestra una vez, con todas sus notas
  const unique = measures.filter((measure, index) => measures.findIndex((item) => item.number === measure.number) === index);
  return unique.map((measure) => {
    const notes = result.notes.filter((note) => note.measure === measure.number);
    if (notes.length === 0) return { number: measure.number, notes: 0, score: null };
    const onTime = notes.filter((note) => note.verdict === 'on-time').length;
    const late = notes.filter((note) => note.verdict === 'late').length;
    return { number: measure.number, notes: notes.length, score: (onTime + late * 0.5) / notes.length };
  });
}

/**
 * El tramo más débil para la sugerencia: el peor compás por debajo de `threshold`
 * y, si su vecino también está por debajo, los dos juntos. null si todo salió bien.
 */
export function weakestSpan(map: MeasureScore[], threshold = 0.8): { from: number; to: number } | null {
  const scored = map.filter((measure): measure is MeasureScore & { score: number } => measure.score !== null);
  const worst = scored.reduce<(typeof scored)[number] | null>((best, measure) => (!best || measure.score < best.score ? measure : best), null);
  if (!worst || worst.score >= threshold) return null;
  const index = scored.indexOf(worst);
  const neighbors = [scored[index - 1], scored[index + 1]].filter(
    (measure) => measure && measure.score < threshold && Math.abs(measure.number - worst.number) === 1,
  );
  const partner = neighbors.sort((a, b) => a.score - b.score)[0];
  if (!partner) return { from: worst.number, to: worst.number };
  return { from: Math.min(worst.number, partner.number), to: Math.max(worst.number, partner.number) };
}

/** "el compás 5" o "los compases 5–6". */
export function describeSpan(span: { from: number; to: number }): string {
  return span.from === span.to ? `el compás ${span.from}` : `los compases ${span.from}–${span.to}`;
}

/** Subida automática: +5 % si la pasada salió con ≥ 90 %, sin pasar del tempo original. */
export function nextSpeed(speed: number, precision: number): number {
  return precision >= AUTO_SPEED_PRECISION && speed < 100 ? Math.min(100, speed + 5) : speed;
}
