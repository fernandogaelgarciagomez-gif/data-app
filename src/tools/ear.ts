// Entrenamiento auditivo de la pestaña Herramientas (docs/modulos/08-herramientas.md): intervalos, acordes
// y melodías para repetir en el teclado. Sin pantalla, para poder probarlo.
import { chordKeys, type ChordQuality } from '../music/chords';
import { INTERVALS } from '../lessons/notes';

export type EarMode = 'intervalos' | 'acordes' | 'melodias';
export type EarLevel = 'basico' | 'todos';

export const INTERVAL_SETS: Record<EarLevel, string[]> = {
  basico: ['2M', '3M', '5J', '8J'],
  todos: ['2m', '2M', '3m', '3M', '4J', '5J', '6M', '8J'],
};

export const CHORD_SETS: Record<EarLevel, ChordQuality[]> = {
  basico: ['major', 'minor'],
  todos: ['major', 'minor', 'dim', 'aug'],
};

/** Intervalos seguidos sin error para el logro "Oído fino". */
export const SHARP_EAR_STREAK = 20;

const pick = <T,>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)];

/** Una ronda de intervalo: la nota de abajo entre Do4 y Sol4 y la de arriba según el intervalo. */
export function intervalRound(codes: string[], random: () => number = Math.random): { midis: number[]; answer: string } {
  const root = pick([60, 62, 64, 65, 67], random);
  const answer = pick(codes, random);
  return { midis: [root, root + (INTERVALS[answer]?.semitones ?? 0)], answer };
}

/** Una ronda de acorde: una tríada en estado fundamental con la fundamental entre Do4 y Sol4. */
export function chordRound(qualities: ChordQuality[], random: () => number = Math.random): { midis: number[]; answer: ChordQuality } {
  const answer = pick(qualities, random);
  return { midis: chordKeys(pick([0, 2, 4, 5, 7], random), answer, 60), answer };
}

/** Teclas de las melodías: la posición de Do de la mano derecha. */
export const MELODY_POOL = [60, 62, 64, 65, 67];
export const MELODY_MIN = 3;
export const MELODY_MAX = 8;

/** Una melodía al azar sin notas repetidas seguidas. */
export function melodyRound(length: number, random: () => number = Math.random): number[] {
  const melody: number[] = [];
  while (melody.length < length) {
    const options = MELODY_POOL.filter((midi) => midi !== melody[melody.length - 1]);
    melody.push(pick(options, random));
  }
  return melody;
}

/** Revisa la nota que tocó el alumno al repetir una melodía. */
export function echoNote(melody: number[], index: number, midi: number): { index: number; outcome: 'progress' | 'done' | 'wrong' } {
  if (melody[index] !== midi) return { index: 0, outcome: 'wrong' };
  const next = index + 1;
  return { index: next, outcome: next >= melody.length ? 'done' : 'progress' };
}

/** Largo de la siguiente melodía: crece con cada acierto y baja con cada error, entre 3 y 8 notas. */
export function nextMelodyLength(length: number, correct: boolean): number {
  return Math.max(MELODY_MIN, Math.min(MELODY_MAX, length + (correct ? 1 : -1)));
}
