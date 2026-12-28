import { describe, expect, it } from 'vitest';
import { addNote, eventsInMeasure, handFor, insertAfter, insertInMeasure, measureCount, moveTo, remove, replaceNotes, setDuration, setPitch, switchHand, transpose } from './edit';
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
    expect(transpose(model, first, 1).model.right[0].midis).toEqual([61]);
    expect(transpose(model, { hand: 'right', index: 2 }, -12).model.right[2].midis).toEqual([52, 55]);
  });

  it('al alargar una nota llega hasta la que sigue, sin recorrerla: las manos no se desfasan', () => {
    expect(setDuration(model, first, 2)).toBe(model);
    const longer = setDuration(model, { hand: 'right', index: 1 }, 4);
    expect(longer.right.map((event) => [event.start, event.duration])).toEqual([
      [0, 1],
      [1, 3],
      [4, 2],
    ]);
    expect(setDuration(model, { hand: 'right', index: 2 }, 0.5).right[2].duration).toBe(0.5);
  });

  it('en un acorde mueve, cambia o borra una sola nota', () => {
    const top = { hand: 'right' as const, index: 2, midi: 67 };
    expect(setPitch(model, top, 65).model.right[2].midis).toEqual([64, 65]);
    expect(setPitch(model, top, 64).model).toBe(model); // ya está en el acorde
    expect(transpose(model, { ...top, midi: 64 }, 3).model.right[2].midis).toEqual([67, 68]); // brinca el Sol
    expect(remove(model, top).right[2].midis).toEqual([64]);
    const moved = moveTo(model, top, 6);
    expect(moved.model.right.slice(2)).toEqual([
      { start: 4, duration: 2, midis: [64] },
      { start: 6, duration: 2, midis: [67] },
    ]);
    expect(moved.selection).toEqual({ hand: 'right', index: 3, midi: 67 });
  });

  it('al mover una nota encima de otra, recorta la de antes; en el mismo tiempo, hacen un acorde', () => {
    const over = moveTo(model, { hand: 'right', index: 1, midi: 62 }, 5);
    expect(over.model.right.slice(1)).toEqual([
      { start: 4, duration: 1, midis: [64, 67] },
      { start: 5, duration: 1, midis: [62] },
    ]);
    expect(moveTo(model, { hand: 'right', index: 1, midi: 62 }, 4).model.right[1].midis).toEqual([62, 64, 67]);
    expect(moveTo(model, first, -3).model).toBe(model);
  });

  it('agrega una nota donde se toca, en la mano que anda cerca', () => {
    const added = addNote(model, 'right', 2.5, 65, 4);
    expect(added.model.right[2]).toEqual({ start: 2.5, duration: 1.5, midis: [65] });
    expect(added.selection).toEqual({ hand: 'right', index: 2, midi: 65 });
    expect(handFor(model, 1, 50)).toBe('left');
    expect(handFor(model, 1, 58)).toBe('right');
    expect(handFor({ ...model, left: [] }, 1, 40)).toBe('left');
  });

  it('reemplaza con lo que tocas, borra y agrega', () => {
    expect(replaceNotes(model, first, [64, 60]).model.right[0].midis).toEqual([60, 64]);
    expect(replaceNotes(model, { hand: 'right', index: 2, midi: 67 }, [69]).model.right[2].midis).toEqual([64, 69]);
    expect(remove(model, first).right).toHaveLength(2);
    const added = insertAfter(model, first);
    expect(added.selection).toEqual({ hand: 'right', index: 1 });
    // No hay hueco: el Do se parte en dos corcheas y lo demás no se mueve
    expect(added.model.right.map((event) => [event.start, event.duration])).toEqual([
      [0, 0.5],
      [0.5, 0.5],
      [1, 1],
      [4, 2],
    ]);
    expect(insertAfter(model, { hand: 'right', index: 1 }).model.right[2]).toEqual({ start: 2, duration: 1, midis: [62] });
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
