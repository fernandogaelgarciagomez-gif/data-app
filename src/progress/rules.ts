// Reglas del progreso (docs/modulos/09-progreso.md y 05-lecciones.md), sin base de datos para poder probarlas.

/** Días con al menos estos minutos cuentan para la racha. */
export const STREAK_MINUTES = 5;
/** Entre dos notas, una pausa mayor a esta no cuenta como tiempo de práctica. */
export const MAX_ACTIVITY_GAP_MS = 60_000;

/** Fecha local AAAA-MM-DD. */
export function localDay(time: number | Date): string {
  const date = new Date(time);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function previousDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return localDay(new Date(year, month - 1, date - 1));
}

/**
 * Racha: días seguidos con ≥ 5 minutos. Si hoy todavía no llegas a 5, la racha sigue viva desde ayer.
 * `today` en formato AAAA-MM-DD.
 */
export function streakDays(days: { fecha: string; minutos: number }[], today: string): number {
  const practiced = new Set(days.filter((day) => day.minutos >= STREAK_MINUTES).map((day) => day.fecha));
  let cursor = practiced.has(today) ? today : previousDay(today);
  let count = 0;
  while (practiced.has(cursor)) {
    count++;
    cursor = previousDay(cursor);
  }
  return count;
}

/** La racha está por romperse: ayer contó pero hoy todavía no. */
export function streakAtRisk(days: { fecha: string; minutos: number }[], today: string): boolean {
  const minutesToday = days.find((day) => day.fecha === today)?.minutos ?? 0;
  return minutesToday < STREAK_MINUTES && streakDays(days, today) > 0;
}

/** Tiempo de práctica que suma una nota nueva: la pausa desde la nota anterior, si fue corta. */
export function activityGap(lastNoteAt: number | null, now: number): number {
  if (lastNoteAt === null || now <= lastNoteAt) return 0;
  const gap = now - lastNoteAt;
  return gap <= MAX_ACTIVITY_GAP_MS ? gap : 0;
}

/** Una lección está abierta si es la primera o si la anterior está completada. */
export function isUnlocked(lessonId: string, order: string[], completed: Set<string>): boolean {
  const index = order.indexOf(lessonId);
  if (index <= 0) return index === 0;
  return completed.has(order[index - 1]) || completed.has(lessonId);
}

/** La siguiente lección por hacer: la primera abierta sin completar (o la última si ya acabaste todo). */
export function nextLesson(order: string[], completed: Set<string>): string | null {
  return order.find((id) => !completed.has(id)) ?? order[order.length - 1] ?? null;
}

/** Estrellas de una lección: las del paso calificado más bajo; 3 si no tiene pasos calificados. */
export function lessonStars(stepStars: number[]): number {
  return stepStars.length === 0 ? 3 : Math.min(...stepStars);
}

/** Lo que saca una lección. Los pasos que se pueden saltar no cuentan: tocarlos nunca da menos estrellas que saltarlos. */
export function lessonGrade(steps: { tipo: string; opcional?: boolean }[], results: Record<number, { stars?: number; precision?: number }>): { stars: number; precision: number } {
  const graded = Object.entries(results).flatMap(([index, result]) => (result.stars === undefined || steps[Number(index)]?.opcional ? [] : [{ stars: result.stars, precision: result.precision ?? 0 }]));
  return {
    stars: lessonStars(graded.map((result) => result.stars)),
    precision: graded.length ? graded.reduce((sum, result) => sum + result.precision, 0) / graded.length : 1,
  };
}

export type UnitInfo = { id: number; lecciones: string[]; extra?: boolean; despuesDe?: number };

const isComplete = (unit: UnitInfo, completed: Set<string>) => unit.lecciones.length > 0 && unit.lecciones.every((id) => completed.has(id));

/** Unidades de la ruta principal con todas sus lecciones completadas (las extra no cuentan para Bit ni para los logros). */
export function completedUnits(units: UnitInfo[], completed: Set<string>): number[] {
  return units.filter((unit) => !unit.extra && isComplete(unit, completed)).map((unit) => unit.id);
}

/** La unidad (extra o no) tiene todas sus lecciones completadas. */
export function unitComplete(unit: UnitInfo, completed: Set<string>): boolean {
  return isComplete(unit, completed);
}

/**
 * Una lección está abierta: en la ruta principal, si la anterior está completada; en una unidad extra, si la unidad
 * `despuesDe` está completa y la lección anterior de la misma unidad también.
 */
export function isLessonOpen(lessonId: string, units: UnitInfo[], completed: Set<string>): boolean {
  const extra = units.find((unit) => unit.extra && unit.lecciones.includes(lessonId));
  if (!extra) return isUnlocked(lessonId, units.filter((unit) => !unit.extra).flatMap((unit) => unit.lecciones), completed);
  if (completed.has(lessonId)) return true;
  const index = extra.lecciones.indexOf(lessonId);
  if (index > 0) return completed.has(extra.lecciones[index - 1]);
  const before = units.find((unit) => unit.id === extra.despuesDe);
  return before ? isComplete(before, completed) : true;
}

/** La lección que sigue a esta: dentro de su unidad extra, o en la ruta principal. */
export function lessonAfter(lessonId: string, units: UnitInfo[]): string | undefined {
  const extra = units.find((unit) => unit.extra && unit.lecciones.includes(lessonId));
  const order = extra ? extra.lecciones : units.filter((unit) => !unit.extra).flatMap((unit) => unit.lecciones);
  const index = order.indexOf(lessonId);
  return index >= 0 ? order[index + 1] : undefined;
}

export type AchievementId = 'primera-nota' | 'primera-cancion' | 'manos-juntas' | 'semana-musical' | 'perfecto' | 'oido-fino' | 'compositor';

export const ACHIEVEMENTS: { id: AchievementId; titulo: string; condicion: string }[] = [
  { id: 'primera-nota', titulo: 'Primera nota', condicion: 'Toca tu primera nota' },
  { id: 'primera-cancion', titulo: 'Primera canción', condicion: 'Completa una canción con 80 % o más' },
  { id: 'manos-juntas', titulo: 'Manos juntas', condicion: 'Completa la Unidad 4' },
  { id: 'semana-musical', titulo: 'Semana musical', condicion: 'Practica 7 días seguidos' },
  { id: 'perfecto', titulo: 'Perfecto', condicion: '100 % en cualquier pieza en modo tiempo' },
  { id: 'oido-fino', titulo: 'Oído fino', condicion: '20 intervalos seguidos correctos en Ejercicios → Entrenar oído' },
  { id: 'compositor', titulo: 'Compositor', condicion: 'Exporta una composición propia' },
];

export type AchievementContext = {
  notesPlayed: boolean;
  attempts: { cancion: boolean; precision: number; modo: 'espera' | 'tiempo' }[];
  unitsDone: number[];
  streak: number;
};

/** Logros que se cumplen con el contexto actual. */
export function earnedAchievements(context: AchievementContext): AchievementId[] {
  const earned: AchievementId[] = [];
  if (context.notesPlayed) earned.push('primera-nota');
  if (context.attempts.some((attempt) => attempt.cancion && attempt.precision >= 0.8)) earned.push('primera-cancion');
  if (context.unitsDone.includes(4)) earned.push('manos-juntas');
  if (context.streak >= 7) earned.push('semana-musical');
  if (context.attempts.some((attempt) => attempt.modo === 'tiempo' && attempt.precision >= 1)) earned.push('perfecto');
  return earned;
}

/** Mejoras de Bit por unidad completada (docs/modulos/09-progreso.md). */
export const BIT_UPGRADES = [
  'Antena con luz',
  'Visor con expresiones nuevas',
  'Placas de color en los brazos',
  'Audífonos con luz',
  'Insignia ♯ brillante',
  'Chaqueta',
  'Botas con luces al ritmo',
  'Estela holográfica',
  'Teclado flotante propio',
  'Bit v10: versión completa',
];

/** Minutos por día de los últimos `count` días, del más viejo a hoy. */
export function lastDays(days: { fecha: string; minutos: number }[], today: string, count = 7): { fecha: string; minutos: number }[] {
  const byDay = new Map(days.map((day) => [day.fecha, day.minutos]));
  const result: { fecha: string; minutos: number }[] = [];
  let cursor = today;
  for (let i = 0; i < count; i++) {
    result.unshift({ fecha: cursor, minutos: byDay.get(cursor) ?? 0 });
    cursor = previousDay(cursor);
  }
  return result;
}
