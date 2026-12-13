// Cambios de posición de la mano (docs/modulos/03-practica.md, "Cambios de posición"): de dónde a dónde se mueve una mano
// entre dos momentos seguidos, cuáles cuestan más y cómo se ensaya cada uno (con pausas cada vez más cortas).
import type { ExpectedNote, Hand } from '../score/timeline';

export type HandSpot = { notes: number[]; measure: number };

export type HandMove = {
  hand: Hand;
  from: HandSpot;
  to: HandSpot;
  /** salto: la mano viaja por el teclado · acorde: cambia de forma casi en el mismo lugar. */
  kind: 'salto' | 'acorde';
  /** Semitonos que se mueve el centro de la mano (positivo: hacia la derecha del teclado). */
  shift: number;
};

/** A partir de estos semitonos ya no basta con abrir la mano: hay que moverla. */
export const JUMP_SEMITONES = 8;
/** Los más difíciles de cada mano en un tramo; más serían demasiados para una sola sentada. */
export const MAX_MOVES = 2;
/** El cambio que une con el tramo anterior pesa más: ahí es donde uno se queda en blanco. */
const SEAM_BONUS = 4;

const EPSILON = 1e-6;
const center = (notes: number[]) => (notes[0] + notes[notes.length - 1]) / 2;
const keyOf = (move: HandMove) => `${move.from.notes.join('+')}>${move.to.notes.join('+')}`;

/** Lo que toca una mano en cada momento, en orden. */
function spotsOf(notes: ExpectedNote[], hand: Hand): (HandSpot & { beat: number })[] {
  const spots: (HandSpot & { beat: number })[] = [];
  for (const note of notes) {
    if (note.hand !== hand) continue;
    const last = spots[spots.length - 1];
    if (last && Math.abs(last.beat - note.startBeats) < EPSILON) {
      if (!last.notes.includes(note.midi)) last.notes = [...last.notes, note.midi].sort((a, b) => a - b);
    } else spots.push({ beat: note.startBeats, notes: [note.midi], measure: note.measure });
  }
  return spots;
}

/**
 * Los cambios de posición que más cuestan a una mano entre `start` y `end` (negras de la partitura), en el orden en que
 * suenan. Incluye el que llega desde la última nota anterior a `start`, para unir el tramo con el de antes.
 */
export function hardMoves(notes: ExpectedNote[], hand: Hand, start: number, end: number): HandMove[] {
  const spots = spotsOf(notes, hand);
  const found = new Map<string, { move: HandMove; score: number; beat: number }>();
  for (let i = 1; i < spots.length; i++) {
    const [from, to] = [spots[i - 1], spots[i]];
    if (to.beat < start - EPSILON || to.beat >= end - EPSILON) continue;
    const shift = center(to.notes) - center(from.notes);
    const changed = to.notes.filter((midi) => !from.notes.includes(midi)).length;
    const jump = Math.abs(shift) >= JUMP_SEMITONES;
    const chord = from.notes.length >= 2 && to.notes.length >= 2 && changed >= 2;
    if (!jump && !chord) continue;
    const move: HandMove = {
      hand,
      from: { notes: from.notes, measure: from.measure },
      to: { notes: to.notes, measure: to.measure },
      kind: jump ? 'salto' : 'acorde',
      shift,
    };
    const score = Math.abs(shift) + (chord ? 3 + changed : 0) + (from.beat < start - EPSILON ? SEAM_BONUS : 0);
    const before = found.get(keyOf(move));
    if (!before || before.score < score) found.set(keyOf(move), { move, score, beat: to.beat });
  }
  return [...found.values()]
    .sort((a, b) => b.score - a.score || a.beat - b.beat)
    .slice(0, MAX_MOVES)
    .sort((a, b) => a.beat - b.beat)
    .map(({ move }) => move);
}

/** "sube una octava", "baja con un salto" o "cambia de acorde". */
export function moveText(move: HandMove): string {
  if (move.kind === 'acorde') return 'cambia de acorde';
  const size = Math.abs(move.shift);
  return `${move.shift > 0 ? 'sube' : 'baja'} ${size >= 11 && size <= 13 ? 'una octava' : 'con un salto'}`;
}

export type DrillTurn = {
  move: number;
  round: number;
  notes: number[];
  /** Pausa para mover la mano antes de tocar, en milisegundos. */
  pauseMs: number;
  /** Las teclas se iluminan; en la última vuelta la mano llega sola. */
  shown: boolean;
};

/** Vueltas de cada cambio: pausa larga, pausa corta, sin pausa y, al final, sin ver las teclas. */
export const DRILL_ROUNDS = [
  { pauseMs: 2000, shown: true, text: 'Con pausa larga' },
  { pauseMs: 1000, shown: true, text: 'Con pausa corta' },
  { pauseMs: 0, shown: true, text: 'Sin pausa' },
  { pauseMs: 0, shown: false, text: 'Sin ver las teclas' },
];

/** Todo lo que se toca en el ensayo: cada cambio, salida y llegada, en sus cuatro vueltas. */
export function drillTurns(moves: HandMove[]): DrillTurn[] {
  return moves.flatMap((move, index) =>
    DRILL_ROUNDS.flatMap(({ pauseMs, shown }, round) => [
      { move: index, round, notes: move.from.notes, pauseMs: 0, shown },
      { move: index, round, notes: move.to.notes, pauseMs, shown },
    ]),
  );
}
