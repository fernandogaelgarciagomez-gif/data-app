// Qué teclas se dibujan en un celular: las 61 no caben (cada una mediría 10 px), así que se ve solo un tramo.
import { KEYBOARD_RANGES, isBlackKey, type KeyboardSize } from '../music/notes';

export type KeyRange = { low: number; high: number };

/** Ancho mínimo de una tecla blanca para atinarle con el dedo, en px. */
const MIN_WHITE_PX = 34;
/** Lo que ocupan los márgenes de la pantalla y del teclado, en px. */
const SIDES_PX = 36;

const whiteCount = ({ low, high }: KeyRange) => {
  let count = 0;
  for (let midi = low; midi <= high; midi++) if (!isBlackKey(midi)) count++;
  return count;
};

/** La siguiente tecla blanca hacia un lado. */
const nextWhite = (midi: number, step: 1 | -1) => (isBlackKey(midi + step) ? midi + 2 * step : midi + step);

export const contains = (range: KeyRange, midis: number[]) => midis.every((midi) => midi >= range.low && midi <= range.high);

/** El teclado completo si cabe (o si no es un celular: `width` null); si no, null. */
export function wholeKeyboard(size: KeyboardSize, width: number | null): KeyRange | null {
  const full = KEYBOARD_RANGES[size];
  return width === null || whiteCount(full) <= whitesThatFit(width) ? full : null;
}

const whitesThatFit = (width: number) => Math.max(8, Math.floor((width - SIDES_PX) / MIN_WHITE_PX));

/** El tramo que empieza en `start` (un Do), recorrido si se sale del teclado. */
export function rangeFrom(size: KeyboardSize, width: number, start: number): KeyRange {
  const full = KEYBOARD_RANGES[size];
  let low = Math.min(full.high, Math.max(full.low, start));
  let high = low;
  for (let missing = whitesThatFit(width) - 1; missing > 0; missing--) {
    if (high < full.high) high = nextWhite(high, 1);
    else if (low > full.low) low = nextWhite(low, -1);
  }
  return { low, high };
}

/** El tramo con todas las notas de `midis`, centrado en ellas; las teclas se angostan si no caben de otra forma. */
export function rangeAround(size: KeyboardSize, width: number, midis: number[]): KeyRange {
  const full = KEYBOARD_RANGES[size];
  const inside = midis.filter((midi) => midi >= full.low && midi <= full.high);
  if (inside.length === 0) return rangeFrom(size, width, defaultStart(width));
  let low = Math.min(...inside);
  let high = Math.max(...inside);
  if (isBlackKey(low)) low--;
  if (isBlackKey(high)) high++;
  for (let missing = whitesThatFit(width) - whiteCount({ low, high }), up = true; missing > 0; missing--, up = !up) {
    if ((up || low <= full.low) && high < full.high) high = nextWhite(high, 1);
    else if (low > full.low) low = nextWhite(low, -1);
  }
  return { low, high };
}

/** Dónde empieza el tramo si nadie pide otra cosa: Do4, o Do3 si caben dos octavas. */
export const defaultStart = (width: number) => (whitesThatFit(width) >= 14 ? 48 : 60);

/** El Do de esa nota o el anterior. */
export const octaveStart = (midi: number) => Math.floor(midi / 12) * 12;
