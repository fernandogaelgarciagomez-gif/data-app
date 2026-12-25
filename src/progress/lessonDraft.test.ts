// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { Lesson } from '../lessons/content';
import { draftStep, pendingStep, readLessonDraft, writeLessonDraft } from './lessonDraft';

const lesson = {
  id: 'u01-l02',
  pasos: [{ tipo: 'explicacion', texto: '' }, { tipo: 'quiz', pregunta: '', opciones: [], correcta: 0 }, { tipo: 'cancion', partitura: 'a.musicxml', tempo: 60, modo: 'espera' }],
} as unknown as Lesson;

beforeEach(() => localStorage.clear());

describe('lección a medias', () => {
  it('recuerda los pasos hechos y sigue en el primero que falta, por perfil', () => {
    expect(draftStep(1, lesson)).toBeNull();
    writeLessonDraft(1, lesson, { 0: {}, 1: { stars: 2, precision: 0.8 } });
    expect(readLessonDraft(1, lesson)).toEqual({ 0: {}, 1: { stars: 2, precision: 0.8 } });
    expect(draftStep(1, lesson)).toBe(3);
    expect(draftStep(2, lesson)).toBeNull();
  });

  it('con todos los pasos hechos se queda en el último, donde se termina', () => {
    expect(pendingStep(lesson, { 0: {}, 1: {}, 2: {} })).toBe(2);
  });

  it('se borra al vaciarla, y no se usa si está dañada o si cambiaron los pasos de la lección', () => {
    writeLessonDraft(1, lesson, { 0: {} });
    expect(readLessonDraft(1, { ...lesson, pasos: lesson.pasos.slice(0, 2) })).toBeNull();
    writeLessonDraft(1, lesson, {});
    expect(localStorage.length).toBe(0);
    localStorage.setItem('data:leccion:1:u01-l02', '{mal');
    expect(readLessonDraft(1, lesson)).toBeNull();
  });
});
