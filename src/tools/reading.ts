// Lectura a primera vista de la pestaña Herramientas (docs/modulos/08-herramientas.md): "Encuentra la nota"
// contrarreloj y qué notas te cuesta más leer. Sin pantalla, para poder probarlo.
import { noteName } from '../music/notes';
import { readingPool } from '../lessons/notes';

export type ReadingClef = 'sol' | 'fa';
export type ReadingLevel = 'posicion' | 'amplio';

/** Rango de notas por clave y nivel: la posición de Do o casi todo el pentagrama. */
export const READING_RANGES: Record<ReadingClef, Record<ReadingLevel, [string, string]>> = {
  sol: { posicion: ['C4', 'G4'], amplio: ['C4', 'A5'] },
  fa: { posicion: ['C3', 'G3'], amplio: ['E2', 'C4'] },
};

/** Segundos de cada partida. */
export const READING_SECONDS = 60;

export function readingNotes(clef: ReadingClef, level: ReadingLevel): number[] {
  return readingPool(READING_RANGES[clef][level]);
}

/** La nota como la dibuja el pentagrama de las lecciones: "E4/w". */
export function staffNote(midi: number): string {
  return `${noteName(midi, 'abc')}/w`;
}

export type ReadingHit = { midi: number; ms: number; ok: boolean };

export type NoteStat = { midi: number; attempts: number; errors: number; averageMs: number };

/** Cuántas veces salió cada nota, cuántos errores tuvo y cuánto tardaste en promedio en los aciertos; las más lentas primero. */
export function readingStats(hits: ReadingHit[]): NoteStat[] {
  const byNote = new Map<number, { attempts: number; errors: number; totalMs: number; okCount: number }>();
  for (const hit of hits) {
    const current = byNote.get(hit.midi) ?? { attempts: 0, errors: 0, totalMs: 0, okCount: 0 };
    current.attempts++;
    if (hit.ok) {
      current.okCount++;
      current.totalMs += hit.ms;
    } else current.errors++;
    byNote.set(hit.midi, current);
  }
  return [...byNote.entries()]
    .map(([midi, item]) => ({ midi, attempts: item.attempts, errors: item.errors, averageMs: item.okCount ? item.totalMs / item.okCount : Infinity }))
    .sort((a, b) => b.errors - a.errors || b.averageMs - a.averageMs);
}
