// Partituras importadas por el alumno (docs/modulos/06-importar.md). Viven en IndexedDB, por perfil.
import { db, type ImportedScore } from '../progress/db';
import { useProgressStore } from '../progress/progress';
import { parseScore } from '../score/timeline';
import { scoreInfo } from './explain';
import { midiToModel } from './midi';
import { toMusicXml } from './model';
import { unzipMxl } from './mxl';

export const MAX_FILE_MB = 20;
export const ACCEPTED = '.musicxml,.xml,.mxl,.mid,.midi';

function profileId(): number {
  const id = useProgressStore.getState().profileId;
  if (id === null) throw new Error('No hay un perfil activo.');
  return id;
}

const baseName = (name: string) => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Partitura';

/** Convierte un archivo en MusicXML. Lanza un error con un mensaje para el alumno si no se puede. */
export async function fileToMusicXml(file: File): Promise<{ xml: string; origen: ImportedScore['origen'] }> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`El archivo pesa más de ${MAX_FILE_MB} MB.`);
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (extension === 'mxl') return { xml: await unzipMxl(await file.arrayBuffer()), origen: 'musicxml' };
  if (extension === 'musicxml' || extension === 'xml') return { xml: await file.text(), origen: 'musicxml' };
  if (extension === 'mid' || extension === 'midi') return { xml: toMusicXml(midiToModel(await file.arrayBuffer(), baseName(file.name))), origen: 'midi' };
  if (extension === 'pdf') throw new Error('Los PDF se leen con el servidor de partituras.');
  throw new Error('Ese tipo de archivo no se puede importar. Usa MusicXML (.musicxml, .xml, .mxl) o MIDI (.mid).');
}

/** Importa un archivo a la biblioteca del perfil activo. Devuelve el id. */
export async function importFile(file: File): Promise<number> {
  const { xml, origen } = await fileToMusicXml(file);
  return saveImported(xml, origen, baseName(file.name));
}

/** Guarda un MusicXML ya convertido (también lo usa el OMR). */
export async function saveImported(xml: string, origen: ImportedScore['origen'], fallbackTitle: string): Promise<number> {
  // El visor reconoce el MusicXML por la declaración inicial
  const trimmed = xml.replace(/^\uFEFF/, '').trim();
  const clean = trimmed.startsWith('<?xml') ? trimmed : `<?xml version="1.0" encoding="UTF-8"?>\n${trimmed}`;
  const parsed = parseScore(clean);
  if (parsed.notes.length === 0) throw new Error('La partitura no tiene notas que tocar.');
  const info = scoreInfo(clean);
  return db.biblioteca.add({
    perfilId: profileId(),
    titulo: info.title || fallbackTitle,
    autor: info.composer,
    origen,
    musicxml: clean,
    tempo: info.tempo ?? 80,
    fecha: Date.now(),
  });
}

export function listImported(): Promise<ImportedScore[]> {
  return db.biblioteca.where('perfilId').equals(profileId()).reverse().sortBy('fecha');
}

export async function getImported(id: number): Promise<ImportedScore | undefined> {
  const score = await db.biblioteca.get(id);
  return score && score.perfilId === profileId() ? score : undefined;
}

export async function updateImported(id: number, changes: Partial<Pick<ImportedScore, 'titulo' | 'autor' | 'musicxml' | 'tempo' | 'editada'>>): Promise<void> {
  await db.biblioteca.update(id, changes);
}

export async function deleteImported(id: number): Promise<void> {
  await db.biblioteca.delete(id);
}
