// Biblioteca de partituras incluidas. El índice lo genera `pnpm contenido:partituras`.
import { fetchContent } from '../fetchContent';

export type ScoreKind = 'ejercicio' | 'ritmo' | 'cancion';

export type ScoreEntry = {
  id: string;
  archivo: string;
  titulo: string;
  compositor: string;
  unidad: number;
  tipo: ScoreKind;
  tempo: number;
  /** Partituras importadas: el MusicXML viene aquí y no en un archivo. */
  xml?: string;
};

const BASE = '/contenido/partituras/';

let cache: Promise<ScoreEntry[]> | null = null;

export function loadLibrary(): Promise<ScoreEntry[]> {
  cache ??= fetchContent(`${BASE}indice.json`).then((response) => {
    if (!response.ok) throw new Error(`No se pudo leer el índice de partituras (${response.status})`);
    return response.json() as Promise<ScoreEntry[]>;
  });
  cache.catch(() => {
    cache = null; // permite reintentar
  });
  return cache;
}

/** Lo que se le da al visor: el MusicXML de una importada o la URL de una incluida. */
export function scoreSource(entry: ScoreEntry): string {
  return entry.xml ?? scoreUrl(entry);
}

export function scoreUrl(entry: ScoreEntry): string {
  return `${BASE}${entry.archivo}`;
}
