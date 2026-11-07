import { describe, expect, it } from 'vitest';
import { analyzeChord, chordKeys, chordName, chordSymbol, detectChord, intervalName } from './chords';

describe('acordes', () => {
  it('reconoce tríadas mayores, menores, disminuidas y aumentadas', () => {
    expect(detectChord([60, 64, 67])).toBe('C');
    expect(detectChord([57, 60, 64])).toBe('Am');
    expect(detectChord([59, 62, 65])).toBe('Bdim');
    expect(detectChord([60, 64, 68])).toBe('Caug');
  });

  it('reconoce séptimas', () => {
    expect(detectChord([55, 59, 62, 65])).toBe('G7');
    expect(detectChord([60, 64, 67, 71])).toBe('Cmaj7');
    expect(detectChord([57, 60, 64, 67])).toBe('Am7');
  });

  it('dice el nombre en español y en cifrado americano', () => {
    expect(analyzeChord([57, 60, 64, 67])?.name).toBe('La menor séptima');
    expect(analyzeChord([57, 60, 64, 67], 'abc')?.name).toBe('A menor séptima');
    expect(chordName(3, 'major', 'do-re-mi')).toBe('Mi♭ mayor');
    expect(chordSymbol(10, 'minor')).toBe('Bbm');
  });

  it('dice la inversión según la nota del bajo', () => {
    expect(analyzeChord([60, 64, 67])).toMatchObject({ inversion: 0, inversionName: 'estado fundamental' });
    expect(analyzeChord([64, 67, 72])).toMatchObject({ symbol: 'C', inversion: 1, inversionName: 'primera inversión' });
    expect(analyzeChord([55, 60, 64])).toMatchObject({ symbol: 'C', inversion: 2 });
    expect(analyzeChord([59, 62, 67])).toMatchObject({ symbol: 'G', inversion: 1 });
  });

  it('no inventa un acorde con menos de tres notas distintas', () => {
    expect(analyzeChord([60, 64])).toBeNull();
    expect(analyzeChord([60, 72, 84])).toBeNull();
  });

  it('arma las teclas de un acorde en estado fundamental', () => {
    expect(chordKeys(0, 'major')).toEqual([60, 64, 67]);
    expect(chordKeys(9, 'minor')).toEqual([69, 72, 76]);
    expect(chordKeys(7, '7', 48)).toEqual([55, 59, 62, 65]);
  });

  it('nombra intervalos', () => {
    expect(intervalName(60, 64)).toBe('tercera mayor');
    expect(intervalName(67, 60)).toBe('quinta justa');
    expect(intervalName(60, 72)).toBe('octava');
    expect(intervalName(60, 76)).toBe('tercera mayor (más de una octava)');
  });
});

// Casos de la meta de docs/10-pruebas.md: tríadas en las 12 tonalidades, inversiones, séptimas, notas dobladas y abiertas
const ROOTS: [string, number][] = [
  ['C', 60], ['C#', 61], ['D', 62], ['Eb', 63], ['E', 64], ['F', 65], ['F#', 66], ['G', 67], ['Ab', 68], ['A', 69], ['Bb', 70], ['B', 71],
];

describe('acordes: casos de la tabla', () => {
  it.each(ROOTS)('%s mayor en estado fundamental', (symbol, root) => {
    expect(analyzeChord([root, root + 4, root + 7])).toMatchObject({ symbol, inversion: 0 });
  });

  it.each(ROOTS)('%s menor en estado fundamental', (symbol, root) => {
    expect(analyzeChord([root, root + 3, root + 7])).toMatchObject({ symbol: `${symbol}m`, inversion: 0 });
  });

  it.each<[string, number[], string, number | null]>([
    ['Do con Mi en el bajo', [52, 60, 64, 67], 'C', 1],
    ['Do con Sol en el bajo', [43, 60, 64, 67], 'C', 2],
    ['Do abierto en dos octavas', [48, 55, 64, 72], 'C', 0],
    ['Do con notas dobladas', [36, 48, 60, 64, 67, 72], 'C', 0],
    ['Do con novena agregada', [60, 62, 64, 67], 'C', 0],
    ['Sol menor con Si bemol en el bajo', [58, 62, 67], 'Gm', 1],
    ['Si disminuido con Re en el bajo', [62, 65, 71], 'Bdim', 1],
    ['Fa sostenido disminuido', [66, 69, 72], 'F#dim', 0],
    ['Do aumentado', [48, 52, 56], 'Caug', 0],
    ['Mi aumentado (mismas teclas que Do aumentado, otro bajo)', [52, 56, 60], 'Eaug', 0],
    ['La bemol menor', [68, 71, 75], 'Abm', 0],
    ['Fa séptima', [53, 57, 60, 63], 'F7', 0],
    ['Mi séptima', [52, 56, 59, 62], 'E7', 0],
    ['Sol séptima en primera inversión', [59, 62, 65, 67], 'G7', 1],
    ['Sol séptima en segunda inversión', [62, 65, 67, 71], 'G7', 2],
    ['Sol séptima en tercera inversión', [65, 67, 71, 74], 'G7', 3],
    ['Re menor séptima', [62, 65, 69, 72], 'Dm7', 0],
    ['Do sostenido menor séptima', [61, 64, 68, 71], 'C#m7', 0],
    ['Fa mayor séptima', [65, 69, 72, 76], 'Fmaj7', 0],
    ['Mi bemol mayor séptima', [63, 67, 70, 74], 'Ebmaj7', 0],
    ['La menor séptima con Do en el bajo', [60, 64, 67, 69], 'Am7', 1],
  ])('%s', (_, midis, symbol, inversion) => {
    expect(analyzeChord(midis)).toMatchObject({ symbol, inversion });
  });

  it('la tercera inversión tiene nombre', () => {
    expect(analyzeChord([65, 67, 71, 74])?.inversionName).toBe('tercera inversión');
  });

  it('el nombre sigue la nomenclatura elegida', () => {
    expect(analyzeChord([70, 74, 77])?.name).toBe('Si♭ mayor');
    expect(analyzeChord([70, 74, 77], 'abc')?.name).toBe('B♭ mayor');
    expect(analyzeChord([66, 69, 73])?.name).toBe('Fa♯ menor');
  });

  it('tres teclas seguidas no son un acorde', () => {
    expect(analyzeChord([60, 61, 62])).toBeNull();
  });
});
