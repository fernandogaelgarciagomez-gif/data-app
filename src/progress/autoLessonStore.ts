// El avance de Aprender paso a paso vive en localStorage, por perfil y partitura (docs/06-modelo-de-datos.md).
// Aquí está la clave y lo que necesita el respaldo; la pantalla decide qué significa cada campo.
import { readStored, safeStorage, storedKeys, writeStored } from '../state/storage';

const prefix = (profileId: number | null) => `data:leccion-auto:${profileId ?? 'sin-perfil'}:`;

export const autoLessonKey = (profileId: number | null, scoreId: string) => `${prefix(profileId)}${scoreId}`;

export type SavedAutoLesson = { partituraId: string; avance: object };

export function readAutoLessons(profileId: number): SavedAutoLesson[] {
  const start = prefix(profileId);
  return storedKeys(start).flatMap((key) => {
    try {
      const avance: unknown = JSON.parse(readStored(key) ?? 'null');
      return typeof avance === 'object' && avance !== null ? [{ partituraId: key.slice(start.length), avance }] : [];
    } catch {
      return []; // un avance dañado no debe impedir el respaldo
    }
  });
}

/** Cambia todo el avance del perfil por el de la lista. */
export function replaceAutoLessons(profileId: number, lessons: SavedAutoLesson[]): void {
  for (const key of storedKeys(prefix(profileId))) safeStorage.removeItem(key);
  for (const { partituraId, avance } of lessons) writeStored(autoLessonKey(profileId, partituraId), JSON.stringify(avance));
}
