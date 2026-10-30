import { describe, expect, it } from 'vitest';
import { eventsInMeasure, insertAfter, insertInMeasure, measureCount, remove, replaceNotes, setDuration, switchHand, transpose } from './edit';
import type { ScoreModel } from './model';
import { parsePages } from './omr';

const model: ScoreModel = {
  title: 'Prueba',
  composer: '',
  tempo: 80,
  beats: 4,
  beatType: 4,
  fifths: 0,
  right: [
    { start: 0, duration: 1, midis: [60] },
    { start: 1, duration: 1, midis: [62] },
    { start: 4, duration: 2, midis: [64, 67] },
  ],
  left: [{ start: 0, duration: 4, midis: [48] }],
};
const first = { hand: 'right' as const, index: 0 };

describe('editor de corrección', () => {
  it('encuentra las notas de cada compás', () => {
    expect(measureCount(model)).toBe(2);
    expect(eventsInMeasure(model, 'right', 1)).toEqual([0, 1]);
    expect(eventsInMeasure(model, 'right', 2)).toEqual([2]);
  });

  it('sube y baja semitonos u octavas', () => {
    expect(transpose(model, first, 1).right[0].midis).toEqual([61]);
    expect(transpose(model, { hand: 'right', index: 2 }, -12).right[2].midis).toEqual([52, 55]);
  });

  it('al alargar una nota recorre las siguientes', () => {
    const longer = setDuration(model, first, 2);
    expect(longer.right.map((event) => [event.start, event.duration])).toEqual([
      [0, 2],
      [2, 1],
      [5, 2],
    ]);
  });

  it('reemplaza con lo que tocas, borra y agrega', () => {
    expect(replaceNotes(model, first, [64, 60]).right[0].midis).toEqual([60, 64]);
    expect(remove(model, first).right).toHaveLength(2);
    const added = insertAfter(model, first);
    expect(added.selection).toEqual({ hand: 'right', index: 1 });
    expect(added.model.right.map((event) => event.start)).toEqual([0, 1, 2, 5]);
  });

  it('agrega una nota en un compás vacío y cambia de mano', () => {
    const empty = insertInMeasure(model, 'left', 2, 43);
    expect(empty.model.left[empty.selection.index]).toEqual({ start: 4, duration: 1, midis: [43] });
    const moved = switchHand(model, first);
    expect(moved.model.right).toHaveLength(2);
    expect(moved.model.left[moved.selection.index].midis).toEqual([48, 60]); // se une al Do grave que empieza igual
  });
});

describe('páginas del PDF', () => {
  it('entiende rangos y listas', () => {
    expect(parsePages('1-3, 5')).toEqual([1, 2, 3, 5]);
    expect(parsePages('')).toEqual([]);
    expect(() => parsePages('uno')).toThrow('No entiendo');
    expect(() => parsePages('1-12')).toThrow('Máximo 10');
  });
});
