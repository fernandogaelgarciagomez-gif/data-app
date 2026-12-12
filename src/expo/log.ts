// Registro anónimo del modo exposición: cuántas personas probaron, en qué nivel y con qué precisión. Sin nombres y
// aparte del progreso del alumno. Cuenta lo que pasó en el puesto; no mide cuánto aprendió nadie.
import { readStored, writeStored } from '../state/storage';
import { localDay } from '../progress/rules';
import { EXPO_ACTIVITIES, EXPO_LEVELS, type ExpoActivity, type ExpoLevel } from './activities';

const KEY = 'data.exposicion';

export type ExpoEntry = {
  /** Cuándo terminó la actividad (ms). */
  fecha: number;
  /** Número de visitante: cambia con «Siguiente persona» o cuando nadie toca por un rato. */
  visitante: number;
  actividad: string;
  /** 0–1 */
  precision: number;
};

function isEntry(value: unknown): value is ExpoEntry {
  const entry = value as ExpoEntry | null;
  return typeof entry === 'object' && entry !== null && [entry.fecha, entry.visitante, entry.precision].every(Number.isFinite) && typeof entry.actividad === 'string';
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

export type ExpoSummary = { visitors: number; plays: number; levels: { id: ExpoLevel; title: string; plays: number; precision: number | null }[] };

const byId = new Map<string, ExpoActivity>(EXPO_ACTIVITIES.map((activity) => [activity.id, activity]));

export function summarizeExpo(log: ExpoEntry[]): ExpoSummary {
  return {
    visitors: new Set(log.map((entry) => entry.visitante)).size,
    plays: log.length,
    levels: EXPO_LEVELS.map(({ id, title }) => {
      const inLevel = log.filter((entry) => byId.get(entry.actividad)?.level === id);
      const total = inLevel.reduce((sum, entry) => sum + entry.precision, 0);
      return { id, title, plays: inLevel.length, precision: inLevel.length === 0 ? null : total / inLevel.length };
    }),
  };
}

/** Para abrirlo en Excel: un renglón por actividad terminada. */
export function expoCsv(log: ExpoEntry[]): string {
  const rows = log.map((entry) => {
    const activity = byId.get(entry.actividad);
    const time = new Date(entry.fecha).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
    return [localDay(entry.fecha), time, entry.visitante, EXPO_LEVELS.find((level) => level.id === activity?.level)?.title ?? '', `"${activity?.title ?? entry.actividad}"`, Math.round(entry.precision * 100)].join(',');
  });
  return ['fecha,hora,visitante,nivel,actividad,precision_%', ...rows].join('\r\n');
}
