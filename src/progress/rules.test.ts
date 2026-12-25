import { describe, expect, it } from 'vitest';
import {
  activityGap,
  completedUnits,
  earnedAchievements,
  isLessonOpen,
  isUnlocked,
  lastDays,
  lessonAfter,
  lessonGrade, lessonStars,
  localDay,
  nextLesson,
  streakAtRisk,
  streakDays,
} from './rules';

const day = (fecha: string, minutos: number) => ({ fecha, minutos });

describe('racha', () => {
  it('cuenta días seguidos con 5 minutos o más', () => {
    const days = [day('2026-10-27', 6), day('2026-10-28', 10), day('2026-10-29', 5)];
    expect(streakDays(days, '2026-10-29')).toBe(3);
  });

  it('si hoy aún no llegas a 5 minutos, la racha sigue viva desde ayer y está en riesgo', () => {
    const days = [day('2026-10-27', 6), day('2026-10-28', 10), day('2026-10-29', 2)];
    expect(streakDays(days, '2026-10-29')).toBe(2);
    expect(streakAtRisk(days, '2026-10-29')).toBe(true);
  });

  it('un día sin práctica la rompe; cruza meses', () => {
    expect(streakDays([day('2026-10-26', 9), day('2026-10-28', 9)], '2026-10-29')).toBe(1);
    expect(streakDays([day('2026-09-30', 9), day('2026-10-01', 9)], '2026-10-01')).toBe(2);
    expect(streakDays([], '2026-10-29')).toBe(0);
  });

  it('da los últimos 7 días con ceros donde no practicaste', () => {
    const week = lastDays([day('2026-10-29', 12), day('2026-10-27', 4)], '2026-10-29');
    expect(week.map((d) => d.minutos)).toEqual([0, 0, 0, 0, 4, 0, 12]);
    expect(week[0].fecha).toBe('2026-10-23');
  });

  it('usa la fecha local', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('tiempo de práctica', () => {
  it('suma la pausa entre notas si es de un minuto o menos', () => {
    expect(activityGap(null, 1000)).toBe(0);
    expect(activityGap(1000, 3500)).toBe(2500);
    expect(activityGap(0, 61_000)).toBe(0);
  });
});

describe('lecciones', () => {
  const order = ['u01-l01', 'u01-l02', 'u01-l03'];

  it('abre la primera lección y la que sigue a una completada', () => {
    expect(isUnlocked('u01-l01', order, new Set())).toBe(true);
    expect(isUnlocked('u01-l02', order, new Set())).toBe(false);
    expect(isUnlocked('u01-l02', order, new Set(['u01-l01']))).toBe(true);
    expect(isUnlocked('u09-l01', order, new Set())).toBe(false);
  });

  it('propone la primera sin completar', () => {
    expect(nextLesson(order, new Set(['u01-l01']))).toBe('u01-l02');
    expect(nextLesson(order, new Set(order))).toBe('u01-l03');
  });

  it('las estrellas de la lección son las del paso más bajo', () => {
    expect(lessonStars([3, 2, 3])).toBe(2);
    expect(lessonStars([])).toBe(3);
  });

  it('una unidad está completa cuando todas sus lecciones lo están', () => {
    const units = [
      { id: 1, lecciones: ['a', 'b'] },
      { id: 2, lecciones: ['c'] },
    ];
    expect(completedUnits(units, new Set(['a', 'b']))).toEqual([1]);
  });

  it('la unidad extra se abre al completar su unidad previa y no bloquea la ruta principal', () => {
    const units = [
      { id: 9, lecciones: ['u9a', 'u9b'] },
      { id: 10, lecciones: ['u10a'] },
      { id: 11, lecciones: ['xa', 'xb'], extra: true, despuesDe: 9 },
    ];
    expect(isLessonOpen('xa', units, new Set(['u9a']))).toBe(false);
    expect(isLessonOpen('xa', units, new Set(['u9a', 'u9b']))).toBe(true);
    expect(isLessonOpen('xb', units, new Set(['u9a', 'u9b']))).toBe(false);
    expect(isLessonOpen('xb', units, new Set(['u9a', 'u9b', 'xa']))).toBe(true);
    // La Unidad 10 sigue a la 9 aunque la extra esté sin hacer
    expect(isLessonOpen('u10a', units, new Set(['u9a', 'u9b']))).toBe(true);
    expect(lessonAfter('u9b', units)).toBe('u10a');
    expect(lessonAfter('xa', units)).toBe('xb');
    expect(lessonAfter('xb', units)).toBeUndefined();
    // No cuenta para las mejoras de Bit
    expect(completedUnits(units, new Set(['u9a', 'u9b', 'xa', 'xb']))).toEqual([9]);
  });
});

describe('logros', () => {
  it('reconoce cada logro', () => {
    expect(
      earnedAchievements({
        notesPlayed: true,
        attempts: [
          { cancion: true, precision: 0.85, modo: 'espera' },
          { cancion: false, precision: 1, modo: 'tiempo' },
        ],
        unitsDone: [1, 2, 3, 4],
        streak: 7,
      }),
    ).toEqual(['primera-nota', 'primera-cancion', 'manos-juntas', 'semana-musical', 'perfecto']);
  });

  it('el 100 % en modo espera no cuenta como Perfecto, y una canción con 70 % no cuenta', () => {
    expect(
      earnedAchievements({
        notesPlayed: false,
        attempts: [
          { cancion: true, precision: 0.7, modo: 'tiempo' },
          { cancion: false, precision: 1, modo: 'espera' },
        ],
        unitsDone: [],
        streak: 2,
      }),
    ).toEqual([]);
  });
});

describe('estrellas de una lección con pasos que se pueden saltar', () => {
  const steps = [{ tipo: 'ejercicio', opcional: true }, { tipo: 'ejercicio' }, { tipo: 'cancion' }];
  it('tocar un paso opcional nunca da menos que saltarlo', () => {
    const needed = { 1: { stars: 3, precision: 1 }, 2: { stars: 2, precision: 0.8 } };
    expect(lessonGrade(steps, { 0: {}, ...needed })).toEqual({ stars: 2, precision: 0.9 });
    expect(lessonGrade(steps, { 0: { stars: 1, precision: 0.6 }, ...needed })).toEqual({ stars: 2, precision: 0.9 });
  });
  it('sin pasos calificados son 3 estrellas', () => {
    expect(lessonGrade(steps, { 0: {} })).toEqual({ stars: 3, precision: 1 });
  });
});
