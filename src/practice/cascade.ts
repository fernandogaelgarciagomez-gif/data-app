// Modo cascada (docs/modulos/03-practica.md): las notas caen sobre el teclado. Aquí solo van las cuentas;
// el dibujo está en src/screens/score/Cascade.tsx.
import type { ExpectedNote } from '../score/timeline';
import type { GradedNote, Verdict } from './grader';
import type { Hands } from './session';

const EPSILON = 1e-6;
const MIN_VISIBLE_BEATS = 6;
const MAX_VISIBLE_BEATS = 12;
/** Cuánto tarda la cascada en alcanzar el cursor en modo espera, en ms. */
const EASE_MS = 90;
const MAX_LABEL_PX = 11;
const MIN_LABEL_PX = 7;
const LABEL_SIDE_MARGIN_PX = 1;
const LABEL_HEIGHT_MARGIN_PX = 3;
/** Ancho de un carácter de la letra de datos (JetBrains Mono), en proporción a su tamaño. */
const MONO_CHAR_WIDTH = 0.62;

export type CascadeKey = { midi: number; black: boolean; left: number; width: number };

export type CascadeBlock = {
  id: string;
  midi: number;
  hand: ExpectedNote['hand'];
  black: boolean;
  /** Posición y ancho en porcentaje del ancho del teclado (los mismos de la tecla). */
  left: number;
  width: number;
  startBeats: number;
  durationBeats: number;
};

export type BlockState = 'played' | 'current' | 'upcoming';

/** Una barra por nota, en la columna de su tecla. Las notas que no caben en el teclado elegido se cuentan aparte. */
export function cascadeBlocks(notes: ExpectedNote[], keys: CascadeKey[]): { blocks: CascadeBlock[]; outOfRange: number } {
  const byMidi = new Map(keys.map((key) => [key.midi, key]));
  const blocks: CascadeBlock[] = [];
  let outOfRange = 0;
  for (const note of notes) {
    const key = byMidi.get(note.midi);
    if (!key) {
      outOfRange++;
      continue;
    }
    blocks.push({
      id: note.id,
      midi: note.midi,
      hand: note.hand,
      black: key.black,
      left: key.left,
      width: key.width,
      startBeats: note.startBeats,
      durationBeats: note.durationBeats,
    });
  }
  return { blocks, outOfRange };
}

/**
 * Tamaño de letra para que el nombre quepa en su bloque, en px; null si ni así cabe (teclas negras de un teclado
 * de 88, o notas muy cortas): la nota se distingue por su columna, como las teclas negras sin nombre del teclado.
 */
export function labelFontSize(text: string, blockWidth: number, blockHeight: number): number | null {
  const size = Math.min(MAX_LABEL_PX, (blockWidth - LABEL_SIDE_MARGIN_PX) / (text.length * MONO_CHAR_WIDTH));
  return size < MIN_LABEL_PX || blockHeight < size + LABEL_HEIGHT_MARGIN_PX ? null : size;
}

/** Dónde va una nota respecto a la línea del teclado: ya pasó, toca ahora o viene en camino. */
export function blockState(block: Pick<CascadeBlock, 'startBeats'>, beat: number): BlockState {
  if (Math.abs(block.startBeats - beat) < EPSILON) return 'current';
  return block.startBeats < beat ? 'played' : 'upcoming';
}

/** Cuántas negras caben a la vista: dos compases, sin que un compás muy corto o muy largo la vuelva incómoda. */
export function visibleBeats(beatsPerMeasure: number): number {
  return Math.min(MAX_VISIBLE_BEATS, Math.max(MIN_VISIBLE_BEATS, beatsPerMeasure * 2));
}

/** Acerca la cascada a su destino sin brincos, y llega exacto para que la nota quede justo sobre la línea. */
export function easeBeat(current: number, target: number, elapsedMs: number): number {
  const next = target + (current - target) * Math.exp(-elapsedMs / EASE_MS);
  return Math.abs(next - target) < 0.002 ? target : next;
}

/** Si la mano de esta nota es la que toca el alumno; la otra la toca la app y se ve apagada. */
export function isOwnHand(hand: ExpectedNote['hand'], hands: Hands): boolean {
  return hands === 'both' || hand === hands;
}

/**
 * El resultado de cada nota mientras se toca. El motor marca como omitida toda nota que no se ha tocado,
 * también las que apenas vienen: solo cuenta como omitida cuando ya pasó su oportunidad.
 */
export function liveVerdicts(notes: GradedNote[], nowMs: number, lateWindowMs: number): Map<string, Verdict> {
  const verdicts = new Map<string, Verdict>();
  for (const note of notes) {
    if (note.verdict !== 'missed' || note.tExpected + lateWindowMs < nowMs) verdicts.set(note.id, note.verdict);
  }
  return verdicts;
}

/** La marca que acompaña al color del resultado: la calificación no se distingue solo por color. */
export const VERDICT_MARK: Record<Verdict, string> = { 'on-time': '✓', late: '~', wrong: '✗', missed: '○' };
