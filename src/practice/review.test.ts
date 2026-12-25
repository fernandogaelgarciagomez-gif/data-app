import { describe, expect, it } from 'vitest';
import { addDays, afterReview, daysBetween, dueParts, learnedParts, MAX_PARTS, memoryParts, sessionParts, whenText, type ReviewState } from './review';

const TODAY = '2026-12-24';
// Dos partes, el nivel de memoria y la canción completa, de memoria sin prisa y a tiempo
const SIGNATURE = ['1-4-both-espera-100', '1-4-both-memoriaespera-100', '5-8-both-memoriaespera-100', '1-8-both-memoriaespera-100', '1-8-both-memoriatiempo-58/72'].join('|');
const part = (from: number, to: number) => ({ from, to });

describe('qué partes están superadas', () => {
  it('solo las que se tocaron de memoria, no las que se vieron', () => {
    expect(memoryParts(SIGNATURE)).toEqual([part(1, 4), part(5, 8)]);
    expect(learnedParts({ signature: SIGNATURE, results: { 0: {} } })).toEqual([]);
    expect(learnedParts({ signature: SIGNATURE, results: { 0: {}, 2: {} } })).toEqual([part(5, 8)]);
  });

  it('tocar de memoria el nivel o la canción completa cuenta para todas sus partes', () => {
    expect(learnedParts({ signature: SIGNATURE, results: { 3: {} } })).toEqual([part(1, 4), part(5, 8)]);
    expect(learnedParts({ signature: SIGNATURE, results: { 4: {} } })).toEqual([part(1, 4), part(5, 8)]);
  });

  it('una canción de una sola parte también se repasa', () => {
    expect(learnedParts({ signature: '1-4-both-memoriaespera-100|1-4-both-tiempo-72|1-4-both-memoriatiempo-58/72', results: { 0: {} } })).toEqual([part(1, 4)]);
  });

  it('un avance dañado no rompe nada', () => {
    expect(learnedParts({})).toEqual([]);
    expect(learnedParts({ signature: SIGNATURE, results: null })).toEqual([]);
    expect(learnedParts({ signature: 5, results: {} })).toEqual([]);
  });
});

describe('cuándo se vuelve a pedir', () => {
  it('al día siguiente de aprenderla, luego a los 3 días y después cada 7', () => {
    let state: ReviewState | undefined;
    let day = TODAY;
    const gaps: number[] = [];
    for (let i = 0; i < 5; i++) {
      state = afterReview(state, true, day);
      gaps.push(daysBetween(day, state.toca));
      day = state.toca;
    }
    expect(gaps).toEqual([1, 3, 7, 7, 7]);
  });

  it('si no sale, al día siguiente, y vuelve a empezar', () => {
    const failed = afterReview({ paso: 2, toca: TODAY }, false, TODAY);
    expect(failed).toEqual({ paso: 0, toca: '2026-12-25' });
    expect(afterReview(failed, true, '2026-12-25')).toEqual({ paso: 1, toca: '2026-12-28' });
  });

  it('solo cuenta el primer resultado del día', () => {
    const failed = afterReview({ paso: 1, toca: TODAY }, false, TODAY);
    expect(afterReview(failed, true, TODAY)).toEqual(failed);
    const passed = afterReview({ paso: 1, toca: TODAY }, true, TODAY);
    expect(afterReview(passed, false, TODAY)).toEqual(passed);
  });

  it('las fechas cruzan bien de mes, de año y el cambio de horario', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect([whenText(TODAY, TODAY), whenText('2026-12-25', TODAY), whenText('2026-12-31', TODAY)]).toEqual(['hoy', 'mañana', 'en 7 días']);
  });
});

describe('qué toca hoy', () => {
  it('las atrasadas primero; las que no tienen fecha tocan ya y las futuras no', () => {
    const book = { '1-4': { paso: 0, toca: '2026-12-25' }, '5-8': { paso: 1, toca: '2026-12-20' }, '9-12': { paso: 1, toca: TODAY } };
    expect(dueParts([part(1, 4), part(5, 8), part(9, 12), part(13, 16)], book, TODAY).map(({ from }) => from)).toEqual([5, 9, 13]);
  });

  it('una sesión toma las más atrasadas y las pone en el orden de la canción', () => {
    const due = [40, 30, 20, 10, 1, 50].map((from) => ({ ...part(from, from + 1), toca: TODAY }));
    expect(MAX_PARTS).toBe(5);
    expect(sessionParts(due).map(({ from }) => from)).toEqual([1, 10, 20, 30, 40]);
  });
});
