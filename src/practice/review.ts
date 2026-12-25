// Repaso del día (docs/modulos/03-practica.md): qué partes de una canción toca volver a tocar de memoria. Una parte entra al
// superarla de memoria en Aprender paso a paso y se pide al día siguiente; si sale, a los 3 días y luego cada 7; si no
// sale, otra vez al día siguiente. Sin base de datos ni pantalla, para poder probarlo.
import { localDay } from '../progress/rules';
import type { AutoSection } from './autoLesson';

/** Días hasta el siguiente repaso: tras aprenderla o fallar, tras el primer repaso bueno y tras los demás. */
export const GAPS = [1, 3, 7];
/** Partes por sesión: el repaso debe ser corto. */
export const MAX_PARTS = 5;

/** `paso`: posición en `GAPS`; `toca`: desde qué día (AAAA-MM-DD) se vuelve a pedir. */
export type ReviewState = { paso: number; toca: string };
/** Por parte, con la clave de `partKey`. */
export type ReviewBook = Record<string, ReviewState>;

export type DuePart = AutoSection & { toca: string };

export const partKey = ({ from, to }: AutoSection) => `${from}-${to}`;

const contains = (outer: AutoSection, inner: AutoSection) => outer.from <= inner.from && outer.to >= inner.to;

const toDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

export function addDays(day: string, days: number): string {
  const date = toDate(day);
  date.setDate(date.getDate() + days);
  return localDay(date);
}

/** Días de calendario entre dos fechas; el redondeo absorbe el cambio de horario. */
export const daysBetween = (from: string, to: string) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);

/** Los pasos de memoria de una huella de `lessonSignature`, con su posición. */
function memorySteps(signature: string): (AutoSection & { index: number })[] {
  return signature.split('|').flatMap((step, index) => {
    const match = /^(\d+)-(\d+)-both-memoria/.exec(step);
    return match ? [{ from: Number(match[1]), to: Number(match[2]), index }] : [];
  });
}

/** Las partes que se tocan de memoria: los tramos más chicos, sin los cierres de nivel ni la canción completa. */
export function memoryParts(signature: string): AutoSection[] {
  const steps = memorySteps(signature);
  const parts = steps.filter((step) => !steps.some((other) => partKey(other) !== partKey(step) && contains(step, other)));
  return [...new Map(parts.map(({ from, to }) => [`${from}-${to}`, { from, to }])).values()];
}

/** Las partes ya superadas de memoria, solas o dentro de un nivel o de la canción completa. */
export function learnedParts(progress: { signature?: unknown; results?: unknown }): AutoSection[] {
  const { signature, results } = progress;
  if (typeof signature !== 'string' || typeof results !== 'object' || results === null) return [];
  const done = memorySteps(signature).filter(({ index }) => index in results);
  return memoryParts(signature).filter((part) => done.some((step) => contains(step, part)));
}

/** Las que toca repasar hoy, de la más atrasada a la más reciente. Una sin fecha (de antes de esta función) toca ya. */
export function dueParts(learned: AutoSection[], book: ReviewBook, today: string): DuePart[] {
  return learned
    .map((part) => ({ ...part, toca: book[partKey(part)]?.toca ?? today }))
    .filter((part) => part.toca <= today)
    .sort((a, b) => a.toca.localeCompare(b.toca) || a.from - b.from);
}

/** Las de esta sesión: las más atrasadas, en el orden de la canción. */
export const sessionParts = (due: DuePart[]) => due.slice(0, MAX_PARTS).sort((a, b) => a.from - b.from);

/**
 * Cómo queda una parte después de tocarla de memoria. Solo cuenta el primer resultado del día en que toca: repetirla
 * enseguida no la adelanta ni la atrasa.
 */
export function afterReview(state: ReviewState | undefined, passed: boolean, today: string): ReviewState {
  if (state && state.toca > today) return state;
  const paso = passed && state ? Math.min(state.paso + 1, GAPS.length - 1) : 0;
  return { paso, toca: addDays(today, GAPS[paso]) };
}

/** "mañana" o "en 3 días". */
export function whenText(day: string, today: string): string {
  const days = daysBetween(today, day);
  return days <= 0 ? 'hoy' : days === 1 ? 'mañana' : `en ${days} días`;
}
