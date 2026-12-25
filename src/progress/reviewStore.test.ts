// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { autoLessonKey } from './autoLessonStore';
import { clearReview, dueIn, readReview, readReviews, recordReview, replaceReviews, songsToReview } from './reviewStore';

const TODAY = '2026-12-24';
const SIGNATURE = '1-4-both-memoriaespera-100|5-8-both-memoriaespera-100';
const learn = (scoreId: string, results: Record<number, object>, profile = 1) =>
  localStorage.setItem(autoLessonKey(profile, scoreId), JSON.stringify({ signature: SIGNATURE, index: 0, results }));

beforeEach(() => localStorage.clear());

describe('las fechas del repaso', () => {
  it('lo aprendido hoy se pide mañana, y no hoy', () => {
    learn('oda', { 0: {} });
    recordReview(1, 'oda', [{ from: 1, to: 4 }], true, TODAY);
    expect(dueIn(1, 'oda', TODAY)).toEqual([]);
    expect(dueIn(1, 'oda', '2026-12-25')).toEqual([{ from: 1, to: 4, toca: '2026-12-25' }]);
  });

  it('lo aprendido antes de que existiera el repaso toca hoy', () => {
    learn('oda', { 0: {}, 1: {} });
    expect(dueIn(1, 'oda', TODAY)).toHaveLength(2);
  });

  it('al empezar la canción de nuevo se olvidan las fechas', () => {
    recordReview(1, 'oda', [{ from: 1, to: 4 }], true, TODAY);
    clearReview(1, 'oda');
    expect(readReview(1, 'oda')).toEqual({});
  });

  it('un dato dañado se ignora', () => {
    localStorage.setItem('data:repaso:1:oda', JSON.stringify({ '1-4': { paso: 'x', toca: TODAY }, '5-8': { paso: 1, toca: TODAY } }));
    localStorage.setItem('data:repaso:1:otra', '{mal');
    expect(readReview(1, 'oda')).toEqual({ '5-8': { paso: 1, toca: TODAY } });
    expect(readReview(1, 'otra')).toEqual({});
  });

  it('la canción más atrasada va primero, y cada perfil tiene lo suyo', () => {
    learn('hoy', { 0: {}, 1: {} });
    learn('atrasada', { 0: {} });
    learn('nada', {});
    learn('ajena', { 0: {} }, 2);
    recordReview(1, 'atrasada', [{ from: 1, to: 4 }], true, '2026-12-20');
    expect(songsToReview(1, TODAY)).toEqual([{ scoreId: 'atrasada', parts: 1 }, { scoreId: 'hoy', parts: 2 }]);
  });

  it('se copian y se cambian completas, para el respaldo', () => {
    recordReview(1, 'oda', [{ from: 1, to: 4 }], true, TODAY);
    const saved = readReviews(1);
    recordReview(2, 'vieja', [{ from: 1, to: 4 }], true, TODAY);
    replaceReviews(2, saved);
    expect(readReviews(2)).toEqual(saved);
    expect(readReviews(1)).toEqual(saved);
  });
});
