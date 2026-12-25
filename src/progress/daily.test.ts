import { describe, expect, it } from 'vitest';
import type { Attempt, LessonProgress } from './db';
import { dailyTasks, reviewLesson, scorePath, toolOfTheDay, weakScore } from './daily';

const DAY = 86_400_000;
// Mediodía, para que restar días enteros no cruce la medianoche
const NOW = new Date(2026, 10, 14, 12).getTime();

const attempt = (overrides: Partial<Attempt>): Attempt => ({
  perfilId: 1,
  partituraId: 'oda-alegria-facil',
  fecha: NOW - DAY,
  bpm: 72,
  modo: 'tiempo',
  manos: 'both',
  completa: true,
  cancion: false,
  precision: 0.7,
  estrellas: 1,
  ...overrides,
});

const lesson = (leccionId: string, overrides: Partial<LessonProgress> = {}): LessonProgress => ({
  perfilId: 1,
  leccionId,
  completada: true,
  mejorPrecision: 1,
  estrellas: 3,
  intentos: 1,
  fechaPrimera: NOW - 20 * DAY,
  fechaUltima: NOW - 2 * DAY,
  ...overrides,
});

describe('weakScore', () => {
  it('propone la partitura cuya última pasada completa salió más floja', () => {
    const attempts = [attempt({ precision: 0.7 }), attempt({ partituraId: 'mia-3', precision: 0.55 }), attempt({ partituraId: 'estrellita', precision: 0.95 })];
    expect(weakScore(attempts, NOW)).toEqual({ scoreId: 'mia-3', precision: 0.55 });
  });

  it('cuenta la última pasada de cada partitura: si ya salió bien, no se propone', () => {
    const attempts = [attempt({ precision: 0.5, fecha: NOW - 3 * DAY }), attempt({ precision: 0.96, fecha: NOW - DAY })];
    expect(weakScore(attempts, NOW)).toBeNull();
  });

  it('no cuenta el modo espera, las pasadas de un tramo o una mano, ni lo de hace más de 30 días', () => {
    const attempts = [
      attempt({ modo: 'espera', precision: 0.3 }),
      attempt({ completa: false, precision: 0.3, partituraId: 'a' }),
      attempt({ fecha: NOW - 31 * DAY, precision: 0.3, partituraId: 'b' }),
    ];
    expect(weakScore(attempts, NOW)).toBeNull();
  });

  it('con la misma precisión gana la que lleva más tiempo sin tocarse', () => {
    const attempts = [attempt({ partituraId: 'reciente', fecha: NOW - DAY }), attempt({ partituraId: 'vieja', fecha: NOW - 9 * DAY })];
    expect(weakScore(attempts, NOW)?.scoreId).toBe('vieja');
  });
});

describe('reviewLesson', () => {
  it('propone primero la lección con menos estrellas, y entre iguales la más vieja', () => {
    const lessons = [
      lesson('u01-l01'),
      lesson('u01-l02', { estrellas: 2 }),
      lesson('u01-l03', { estrellas: 1, fechaUltima: NOW - 3 * DAY }),
      lesson('u01-l04', { estrellas: 1, fechaUltima: NOW - 9 * DAY }),
    ];
    expect(reviewLesson(lessons, NOW)).toEqual({ lessonId: 'u01-l04', stars: 1, reason: 'estrellas' });
  });

  it('si todas tienen 3 estrellas, propone la que lleva más de una semana sin tocarse', () => {
    const lessons = [lesson('u01-l01', { fechaUltima: NOW - 8 * DAY }), lesson('u01-l02', { fechaUltima: NOW - 15 * DAY }), lesson('u01-l03')];
    expect(reviewLesson(lessons, NOW)).toEqual({ lessonId: 'u01-l02', stars: 3, reason: 'tiempo' });
  });

  it('no propone lecciones sin completar ni las que se tocaron hoy', () => {
    const lessons = [lesson('u01-l01', { completada: false, estrellas: 0 }), lesson('u01-l02', { estrellas: 1, fechaUltima: NOW - 60_000 }), lesson('u01-l03')];
    expect(reviewLesson(lessons, NOW)).toBeNull();
  });
});

describe('toolOfTheDay', () => {
  it('sin la lección que la enseña, la herramienta no se ofrece', () => {
    expect(toolOfTheDay(new Set(['u01-l01']), NOW)).toBeNull();
    expect(toolOfTheDay(new Set(['u02-l02']), NOW)).toBe('lectura');
  });

  it('las herramientas desbloqueadas se turnan, una por día, y no cambian durante el día', () => {
    const completed = new Set(['u02-l02', 'u02-l03', 'u05-l04', 'u08-l04']);
    const week = [0, 1, 2, 3].map((offset) => toolOfTheDay(completed, NOW + offset * DAY));
    expect(new Set(week)).toEqual(new Set(['lectura', 'ritmo', 'escalas', 'oido']));
    expect(toolOfTheDay(completed, NOW + 5 * 3_600_000)).toBe(week[0]);
  });
});

describe('dailyTasks', () => {
  it('un alumno nuevo no tiene tareas', () => {
    expect(dailyTasks({ attempts: [], lessons: [], now: NOW })).toEqual([]);
  });

  it('arma el ejercicio, la lección y la partitura, en ese orden y con su dirección', () => {
    const tasks = dailyTasks({
      attempts: [attempt({ partituraId: 'mia-3', precision: 0.6 })],
      lessons: [lesson('u02-l02'), lesson('u01-l03', { estrellas: 2 })],
      now: NOW,
    });
    expect(tasks.map((task) => [task.kind, task.to])).toEqual([
      ['herramienta', '/ejercicios?vista=lectura'],
      ['leccion', '/lecciones/u01-l03'],
      ['partitura', '/partituras/mias/3'],
    ]);
    expect(new Set(tasks.map((task) => task.key)).size).toBe(3);
  });

  it('si hay partes de memoria que repasar, van en lugar de la pasada floja: nunca más de tres', () => {
    const tasks = dailyTasks({
      attempts: [attempt({ precision: 0.6 })],
      lessons: [lesson('u02-l02'), lesson('u01-l03', { estrellas: 2 })],
      now: NOW,
      review: { scoreId: 'mia-3', parts: 2 },
    });
    expect(tasks.map((task) => task.kind)).toEqual(['herramienta', 'leccion', 'repaso']);
    expect(tasks[2]).toMatchObject({ to: '/partituras/mias/3/repaso', parts: 2 });
  });

  it('scorePath distingue las partituras del alumno de las incluidas', () => {
    expect(scorePath('estrellita')).toBe('/partituras/estrellita');
    expect(scorePath('mia-12')).toBe('/partituras/mias/12');
  });
});
