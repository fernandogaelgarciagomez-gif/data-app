// Registro anónimo del modo exposición: cuántas personas probaron, en qué nivel y con qué precisión. Sin nombres y
// aparte del progreso del alumno. Cuenta lo que pasó en el puesto; no mide cuánto aprendió nadie.
import { readStored, writeStored } from '../state/storage';
import { localDay } from '../progress/rules';
import { EXPO_ACTIVITIES, EXPO_LEVELS, EXPO_SONGS, type ExpoGroup } from './activities';
import { EXPO_LESSONS } from './lessons';

const KEY = 'data.exposicion';

export type ExpoEntry = {
  /** Cuándo terminó la actividad (ms). */
  fecha: number;
  /** Número de visitante: cambia con «Siguiente persona» o cuando nadie toca por un rato. */
  visitante: number;
  actividad: string;
  /** 0–1; null en las minilecciones, que se terminan pero no se califican. */
  precision: number | null;
};

function isEntry(value: unknown): value is ExpoEntry {
  const entry = value as ExpoEntry | null;
  return typeof entry === 'object' && entry !== null && [entry.fecha, entry.visitante].every(Number.isFinite) && (entry.precision === null || Number.isFinite(entry.precision)) && typeof entry.actividad === 'string';
}

export function readExpoLog(): ExpoEntry[] {
  try {
    const saved: unknown = JSON.parse(readStored(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isEntry) : [];
  } catch {
    return [];
  }
}

export function addExpoEntry(entry: ExpoEntry): ExpoEntry[] {
  const log = [...readExpoLog(), entry];
  writeStored(KEY, JSON.stringify(log));
  return log;
}

export function clearExpoLog(): void {
  writeStored(KEY, '[]');
}

/** El número que le toca a la siguiente persona, también después de cerrar y volver a abrir la app. */
export function nextVisitor(log: ExpoEntry[]): number {
  return log.reduce((last, entry) => Math.max(last, entry.visitante), 0) + 1;
}

export type ExpoSummary = { visitors: number; plays: number; levels: { id: ExpoGroup; title: string; plays: number; precision: number | null }[] };

const GROUPS: { id: ExpoGroup; title: string }[] = [{ id: 'aprende', title: 'Minilecciones' }, { id: 'canciones', title: 'Canciones' }, ...EXPO_LEVELS];

const byId = new Map<string, { level: ExpoGroup; title: string }>([
  ...EXPO_ACTIVITIES.map((activity) => [activity.id, activity] as const),
  ...EXPO_SONGS.map((song) => [song.id, { level: 'canciones', title: song.titulo }] as const),
  ...EXPO_LESSONS.map((lesson) => [lesson.id, { level: 'aprende', title: lesson.title }] as const),
]);

/** Las canciones propias se registran como `mia-3`, sin su título: el registro no guarda qué tienes en la computadora. */
const find = (id: string) => byId.get(id) ?? (id.startsWith('mia-') ? { level: 'canciones' as const, title: 'Canción propia' } : undefined);

export function summarizeExpo(log: ExpoEntry[]): ExpoSummary {
  return {
    visitors: new Set(log.map((entry) => entry.visitante)).size,
    plays: log.length,
    levels: GROUPS.map(({ id, title }) => {
      const inLevel = log.filter((entry) => find(entry.actividad)?.level === id);
      const graded = inLevel.flatMap((entry) => entry.precision ?? []);
      return { id, title, plays: inLevel.length, precision: graded.length === 0 ? null : graded.reduce((sum, precision) => sum + precision, 0) / graded.length };
    }),
  };
}

/** Para abrirlo en Excel: un renglón por actividad terminada. */
export function expoCsv(log: ExpoEntry[]): string {
  const rows = log.map((entry) => {
    const activity = find(entry.actividad);
    const time = new Date(entry.fecha).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
    return [localDay(entry.fecha), time, entry.visitante, GROUPS.find((level) => level.id === activity?.level)?.title ?? '', `"${activity?.title ?? entry.actividad}"`, entry.precision === null ? '' : Math.round(entry.precision * 100)].join(',');
  });
  return ['fecha,hora,visitante,nivel,actividad,precision_%', ...rows].join('\r\n');
}
