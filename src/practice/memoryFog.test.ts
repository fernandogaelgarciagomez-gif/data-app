import { describe, expect, it } from 'vitest';
import { fogCells, noteVisible } from './memoryFog';

const measure = (number: number, startBeats: number) => ({ number, startBeats, beats: 4 });
// Compases 4 a 6 de una canción de 8: el 4 es la entrada
const plan = { offsetBeats: 12, lengthBeats: 12, leadBeats: 4, measures: [measure(4, 12), measure(5, 16), measure(6, 20)] };
const numbers = [3, 4, 5, 6, 7];

describe('niebla de memoria', () => {
  it('antes de empezar se ve la parte, y lo de afuera no', () => {
    expect(fogCells(numbers, plan, 12, 'antes')).toEqual(['nublada', 'clara', 'clara', 'clara', 'nublada']);
  });

  it('al tocar se nubla lo que falta y se despeja lo tocado; la entrada siempre se ve', () => {
    expect(fogCells(numbers, plan, 13, 'tocando')).toEqual(['nublada', 'clara', 'nublada', 'nublada', 'nublada']);
    expect(fogCells(numbers, plan, 17, 'tocando')).toEqual(['nublada', 'clara', 'actual', 'nublada', 'nublada']);
    expect(fogCells(numbers, plan, 20, 'tocando')).toEqual(['nublada', 'clara', 'clara', 'actual', 'nublada']);
  });

  it('al terminar se ve todo', () => {
    expect(fogCells(numbers, plan, 24, 'fin')).toEqual(numbers.map(() => 'clara'));
  });

  it('un compás que se repite sigue nublado hasta la última vez', () => {
    const repeated = { offsetBeats: 0, lengthBeats: 16, leadBeats: 0, measures: [measure(1, 0), measure(2, 4), measure(1, 8), measure(2, 12)] };
    expect(fogCells([1, 2], repeated, 5, 'tocando')).toEqual(['nublada', 'nublada']);
    expect(fogCells([1, 2], repeated, 9, 'tocando')).toEqual(['actual', 'nublada']);
    expect(fogCells([1, 2], repeated, 13, 'tocando')).toEqual(['clara', 'actual']);
  });

  it('en las notas que caen, la actual solo se ve si la app la está dando', () => {
    expect(noteVisible(17, plan, 17, 'tocando', false)).toBe(false);
    expect(noteVisible(17, plan, 17, 'tocando', true)).toBe(true);
    expect(noteVisible(18, plan, 17, 'tocando', true)).toBe(false);
    expect(noteVisible(16, plan, 17, 'tocando', false)).toBe(true);
    expect(noteVisible(13, plan, 12, 'tocando', false)).toBe(true);
    expect(noteVisible(20, plan, 12, 'antes', false)).toBe(true);
    expect(noteVisible(24, plan, 12, 'antes', false)).toBe(false);
  });
});
