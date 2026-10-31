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
