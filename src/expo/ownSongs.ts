// Las canciones propias que Fer elige para el puesto (docs/modulos/14-modo-exposicion.md). Salen de Mis canciones y se quedan en
// esta computadora: aquí solo se guarda cuáles y qué compases.
import { listImported } from '../import/library';
import { melodyOnly } from '../practice/accompanist';
import { planRun } from '../practice/session';
import type { ImportedScore } from '../progress/db';
import type { ScoreEntry } from '../score/library';
import { parseScore, type ParsedScore } from '../score/timeline';
import { readStored, writeStored } from '../state/storage';

const KEY = 'data.exposicion.canciones';
export const MAX_OWN_SONGS = 4;
/** Compases que se proponen al elegir una canción: un fragmento corto. */
const DEFAULT_MEASURES = 8;

export type OwnSong = { id: number; from: number; to: number };

export function readOwnSongs(): OwnSong[] {
  try {
    const saved: unknown = JSON.parse(readStored(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((item) => [item?.id, item?.from, item?.to].every(Number.isFinite)) : [];
  } catch {
    return [];
  }
}

export function writeOwnSongs(songs: OwnSong[]): void {
  writeStored(KEY, JSON.stringify(songs));
}

export function ownEntry(score: ImportedScore): ScoreEntry {
  return { id: `mia-${score.id}`, archivo: '', titulo: score.titulo, compositor: score.autor, unidad: 0, tipo: 'cancion', tempo: score.tempo, xml: score.musicxml };
}

export function defaultSpan(score: ParsedScore): { from: number; to: number } {
  const numbers = score.measures.map((measure) => measure.number);
  return { from: numbers[0] ?? 1, to: numbers[Math.min(DEFAULT_MEASURES, numbers.length) - 1] ?? 1 };
}

/** Cuántas notas toca la visita en ese tramo y cuánto dura a su tempo, en segundos. */
export function spanInfo(score: ParsedScore, span: { from: number; to: number }, tempo: number): { notes: number; seconds: number } {
  const plan = planRun(melodyOnly(score).notes, score.measures, { ...span, hands: 'right' });
  return { notes: plan.expected.length, seconds: Math.round((plan.lengthBeats * 60) / tempo) };
}

export type LoadedOwnSong = { id: number; entry: ScoreEntry; score: ParsedScore };

export async function loadOwnSongs(): Promise<LoadedOwnSong[]> {
  const songs = await listImported();
  return songs.flatMap((song) => {
    try {
      return [{ id: song.id!, entry: ownEntry(song), score: parseScore(song.musicxml) }];
    } catch {
      return []; // una partitura dañada no debe tirar el menú del puesto
    }
  });
}
