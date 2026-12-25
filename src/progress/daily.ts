// Práctica de hoy (docs/modulos/09-progreso.md): con lo que la app ya sabe del alumno arma hasta tres tareas cortas
// de repaso para Inicio. Sin base de datos ni pantalla, para poder probarlo.
import type { Attempt, LessonProgress } from './db';

export type DailyTool = 'lectura' | 'ritmo' | 'escalas' | 'oido';

export type DailyTask =
  /** Una partitura cuya última pasada completa salió floja. */
  | { kind: 'partitura'; key: string; scoreId: string; to: string; precision: number }
  /** Partes de una canción que ya se sabía de memoria y hoy toca repasar (src/practice/review.ts). */
  | { kind: 'repaso'; key: string; scoreId: string; to: string; parts: number }
  /** Una lección completada que quedó con menos de 3 estrellas, o que hace mucho no se toca. */
  | { kind: 'leccion'; key: string; lessonId: string; to: string; stars: number; reason: 'estrellas' | 'tiempo' }
  /** El ejercicio corto del día, de las herramientas que el alumno ya puede usar. */
  | { kind: 'herramienta'; key: string; tool: DailyTool; to: string };

/** Solo se miran los intentos de estos últimos días: lo de antes ya no dice cómo toca hoy el alumno. */
export const RECENT_DAYS = 30;
/** Una pasada completa por debajo de esto se propone para repasar. */
export const WEAK_PRECISION = 0.9;
/** Una lección de 3 estrellas se vuelve a proponer si pasaron estos días sin tocarla. */
export const STALE_DAYS = 7;

const DAY_MS = 86_400_000;

/** Cada herramienta se ofrece cuando el alumno terminó la lección que enseña lo que necesita. */
export const TOOL_UNLOCKS: { tool: DailyTool; after: string }[] = [
  { tool: 'lectura', after: 'u02-l02' },
  { tool: 'ritmo', after: 'u02-l03' },
  { tool: 'escalas', after: 'u05-l04' },
  { tool: 'oido', after: 'u08-l04' },
];

/** La dirección de una partitura: las del alumno llevan el id `mia-<número>`. */
export function scorePath(scoreId: string): string {
  return scoreId.startsWith('mia-') ? `/partituras/mias/${scoreId.slice(4)}` : `/partituras/${scoreId}`;
}

/**
 * La partitura que más conviene repasar: de cada una se toma su última pasada completa en modo tiempo
 * (de los últimos 30 días) y gana la de menor precisión, si quedó por debajo de 90 %.
 */
export function weakScore(attempts: Attempt[], now: number): { scoreId: string; precision: number } | null {
  const latest = new Map<string, Attempt>();
  for (const attempt of attempts) {
    if (attempt.modo !== 'tiempo' || !attempt.completa || now - attempt.fecha > RECENT_DAYS * DAY_MS) continue;
    const previous = latest.get(attempt.partituraId);
    if (!previous || attempt.fecha > previous.fecha) latest.set(attempt.partituraId, attempt);
  }
  const weak = [...latest.values()].filter((attempt) => attempt.precision < WEAK_PRECISION);
  if (weak.length === 0) return null;
  // La más floja; si empatan, la que lleva más tiempo sin tocarse
  weak.sort((a, b) => a.precision - b.precision || a.fecha - b.fecha);
  return { scoreId: weak[0].partituraId, precision: weak[0].precision };
}

/**
 * La lección que más conviene repasar: primero las que quedaron con menos de 3 estrellas (la de menos estrellas,
 * y entre iguales la más vieja); si todas tienen 3, la que lleva más de una semana sin tocarse.
 * Las que se tocaron hoy no se proponen.
 */
export function reviewLesson(lessons: LessonProgress[], now: number): { lessonId: string; stars: number; reason: 'estrellas' | 'tiempo' } | null {
  const startOfToday = new Date(now).setHours(0, 0, 0, 0);
  const done = lessons.filter((lesson) => lesson.completada && lesson.fechaUltima < startOfToday);
  const low = done.filter((lesson) => lesson.estrellas < 3).sort((a, b) => a.estrellas - b.estrellas || a.fechaUltima - b.fechaUltima)[0];
  if (low) return { lessonId: low.leccionId, stars: low.estrellas, reason: 'estrellas' };
  const stale = done.filter((lesson) => now - lesson.fechaUltima > STALE_DAYS * DAY_MS).sort((a, b) => a.fechaUltima - b.fechaUltima)[0];
  return stale ? { lessonId: stale.leccionId, stars: stale.estrellas, reason: 'tiempo' } : null;
}

/** Número del día (días desde 1970 en hora local), para que el ejercicio cambie cada día y no en cada visita. */
function dayNumber(now: number): number {
  const date = new Date(now);
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/** El ejercicio corto de hoy: las herramientas ya desbloqueadas se turnan, una por día. */
export function toolOfTheDay(completed: Set<string>, now: number): DailyTool | null {
  const unlocked = TOOL_UNLOCKS.filter((item) => completed.has(item.after)).map((item) => item.tool);
  return unlocked.length ? unlocked[dayNumber(now) % unlocked.length] : null;
}

/** Las tareas de hoy, en el orden en que conviene hacerlas: calentar con el ejercicio, repasar la lección y luego la pieza. */
export function dailyTasks(input: { attempts: Attempt[]; lessons: LessonProgress[]; now: number; review?: { scoreId: string; parts: number } }): DailyTask[] {
  const { attempts, lessons, now, review } = input;
  const completed = new Set(lessons.filter((lesson) => lesson.completada).map((lesson) => lesson.leccionId));
  const tasks: DailyTask[] = [];

  const tool = toolOfTheDay(completed, now);
  if (tool) tasks.push({ kind: 'herramienta', key: `herramienta:${tool}`, tool, to: `/ejercicios?vista=${tool}` });

  const lesson = reviewLesson(lessons, now);
  if (lesson) tasks.push({ kind: 'leccion', key: `leccion:${lesson.lessonId}`, to: `/lecciones/${lesson.lessonId}`, ...lesson });

  // Lo que se está por olvidar va antes que la pasada floja: siguen siendo tres tareas como máximo
  if (review) {
    tasks.push({ kind: 'repaso', key: `repaso:${review.scoreId}`, to: `${scorePath(review.scoreId)}/repaso`, ...review });
    return tasks;
  }

  const score = weakScore(attempts, now);
  if (score) tasks.push({ kind: 'partitura', key: `partitura:${score.scoreId}`, to: scorePath(score.scoreId), ...score });

  return tasks;
}
