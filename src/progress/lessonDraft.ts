// Una lección a medias (docs/modulos/05-lecciones.md, "Continuar donde te quedaste"): qué pasos ya se hicieron. Vive en
// localStorage, por perfil y lección, y se borra al terminarla.
import type { Lesson } from '../lessons/content';
import { readStored, safeStorage, storedKeys, writeStored } from '../state/storage';

export type DraftResults = Record<number, { stars?: number; precision?: number }>;
type Draft = { firma: string; resultados: DraftResults };
export type SavedDraft = { leccionId: string; avance: object };

const prefix = (profileId: number) => `data:leccion:${profileId}:`;

/** Si el contenido de la lección cambia, los pasos ya no son los mismos y el avance no se usa. */
const signature = (lesson: Lesson) => lesson.pasos.map((step) => ('partitura' in step ? `${step.tipo}:${step.partitura}` : step.tipo)).join('|');

export function readLessonDraft(profileId: number, lesson: Lesson): DraftResults | null {
  try {
    const saved = JSON.parse(readStored(prefix(profileId) + lesson.id) ?? 'null') as Partial<Draft> | null;
    if (!saved || saved.firma !== signature(lesson) || typeof saved.resultados !== 'object' || saved.resultados === null) return null;
    return Object.keys(saved.resultados).length > 0 ? saved.resultados : null;
  } catch {
    return null;
  }
}

/** Sin pasos hechos no hay nada que guardar: se borra. */
export function writeLessonDraft(profileId: number, lesson: Lesson, results: DraftResults): void {
  const key = prefix(profileId) + lesson.id;
  if (Object.keys(results).length === 0) safeStorage.removeItem(key);
  else writeStored(key, JSON.stringify({ firma: signature(lesson), resultados: results } satisfies Draft));
}

/** El primer paso sin hacer; con todos hechos, el último, donde está Terminar lección. */
export function pendingStep(lesson: Lesson, results: DraftResults): number {
  const pending = lesson.pasos.findIndex((_, i) => !(i in results));
  return pending < 0 ? lesson.pasos.length - 1 : pending;
}

/** En qué paso va (desde 1), o null si no está a medias. */
export function draftStep(profileId: number | null, lesson: Lesson | null | undefined): number | null {
  if (profileId === null || !lesson) return null;
  const results = readLessonDraft(profileId, lesson);
  return results && pendingStep(lesson, results) + 1;
}

export function readDrafts(profileId: number): SavedDraft[] {
  const start = prefix(profileId);
  return storedKeys(start).flatMap((key) => {
    try {
      const avance: unknown = JSON.parse(readStored(key) ?? 'null');
      return typeof avance === 'object' && avance !== null ? [{ leccionId: key.slice(start.length), avance }] : [];
    } catch {
      return [];
    }
  });
}

/** Cambia todas las lecciones a medias del perfil por las de la lista (al restaurar un respaldo). */
export function replaceDrafts(profileId: number, drafts: SavedDraft[]): void {
  for (const key of storedKeys(prefix(profileId))) safeStorage.removeItem(key);
  for (const { leccionId, avance } of drafts) writeStored(prefix(profileId) + leccionId, JSON.stringify(avance));
}
