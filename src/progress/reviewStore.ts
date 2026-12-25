// Las fechas del Repaso del día (docs/06-modelo-de-datos.md), en localStorage por perfil y partitura. Qué partes están
// superadas no se repite aquí: se lee del avance de Aprender paso a paso.
import type { AutoSection } from '../practice/autoLesson';
import { afterReview, dueParts, learnedParts, partKey, type DuePart, type ReviewBook, type ReviewState } from '../practice/review';
import { readStored, safeStorage, storedKeys, writeStored } from '../state/storage';
import { autoLessonKey, readAutoLessons } from './autoLessonStore';

const prefix = (profileId: number) => `data:repaso:${profileId}:`;

export type SavedReview = { partituraId: string; partes: object };

const isState = (value: unknown): value is ReviewState => {
  const state = value as Partial<ReviewState> | null;
  return typeof state === 'object' && state !== null && Number.isInteger(state.paso) && state.paso! >= 0 && /^\d{4}-\d\d-\d\d$/.test(String(state.toca));
};

function readObject(key: string): Record<string, unknown> {
  try {
    const saved: unknown = JSON.parse(readStored(key) ?? 'null');
    return typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Una fecha dañada se ignora: esa parte vuelve a tocar hoy. */
export function readReview(profileId: number, scoreId: string): ReviewBook {
  return Object.fromEntries(Object.entries(readObject(prefix(profileId) + scoreId)).filter((entry): entry is [string, ReviewState] => isState(entry[1])));
}

/** Anota el resultado de unas partes tocadas de memoria y devuelve cómo quedaron todas. */
export function recordReview(profileId: number, scoreId: string, parts: AutoSection[], passed: boolean, today: string): ReviewBook {
  const book = readReview(profileId, scoreId);
  for (const part of parts) book[partKey(part)] = afterReview(book[partKey(part)], passed, today);
  writeStored(prefix(profileId) + scoreId, JSON.stringify(book));
  return book;
}

export const clearReview = (profileId: number, scoreId: string) => safeStorage.removeItem(prefix(profileId) + scoreId);

/** Las partes superadas de memoria de una canción. */
export const learnedIn = (profileId: number, scoreId: string) => learnedParts(readObject(autoLessonKey(profileId, scoreId)));

export const dueIn = (profileId: number, scoreId: string, today: string): DuePart[] => dueParts(learnedIn(profileId, scoreId), readReview(profileId, scoreId), today);

/** Las canciones con algo que repasar hoy, primero la más atrasada. */
export function songsToReview(profileId: number, today: string): { scoreId: string; parts: number }[] {
  return readAutoLessons(profileId)
    .map(({ partituraId }) => ({ scoreId: partituraId, due: dueIn(profileId, partituraId, today) }))
    .filter(({ due }) => due.length > 0)
    .sort((a, b) => a.due[0].toca.localeCompare(b.due[0].toca) || b.due.length - a.due.length)
    .map(({ scoreId, due }) => ({ scoreId, parts: due.length }));
}

export function readReviews(profileId: number): SavedReview[] {
  const start = prefix(profileId);
  return storedKeys(start).map((key) => ({ partituraId: key.slice(start.length), partes: readReview(profileId, key.slice(start.length)) }));
}

/** Cambia todas las fechas del perfil por las de la lista. */
export function replaceReviews(profileId: number, reviews: SavedReview[]): void {
  for (const key of storedKeys(prefix(profileId))) safeStorage.removeItem(key);
  for (const { partituraId, partes } of reviews) writeStored(prefix(profileId) + partituraId, JSON.stringify(partes));
}
