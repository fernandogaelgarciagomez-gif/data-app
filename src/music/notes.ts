// Nombres de notas y rangos de teclado.
// Octava científica: MIDI 60 = Do4 = Do central (el manual de Yamaha lo llama C3).

export type Naming = 'do-re-mi' | 'abc';

const SOLFEGE = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const LETTERS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const BLACK_KEYS = new Set([1, 3, 6, 8, 10]);
const LETTER_TO_PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const MIDDLE_C = 60;

export const KEYBOARD_RANGES = {
  61: { low: 36, high: 96 }, // Do2–Do7, como el PSR-E383
  88: { low: 21, high: 108 }, // La0–Do8
} as const;

export type KeyboardSize = keyof typeof KEYBOARD_RANGES;

export function octaveOf(midi: number): number {
  return Math.floor(midi / 12) - 1;
}

export function isBlackKey(midi: number): boolean {
  return BLACK_KEYS.has(((midi % 12) + 12) % 12);
}

/** "Do4", "Fa♯3", o "C4" / "F♯3" con nomenclatura americana. */
export function noteName(midi: number, naming: Naming = 'do-re-mi', withOctave = true): string {
  const names = naming === 'abc' ? LETTERS : SOLFEGE;
  const name = names[((midi % 12) + 12) % 12];
  return withOctave ? `${name}${octaveOf(midi)}` : name;
}

/** Convierte "C4", "F#4" o "Bb3" (formato de las lecciones) a número MIDI. */
export function parseNote(text: string): number | null {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(text.trim());
  if (!match) return null;
  const [, letter, accidental, octave] = match;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (Number(octave) + 1) * 12 + LETTER_TO_PITCH[letter] + shift;
}
