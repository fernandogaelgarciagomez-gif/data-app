import { describe, expect, it } from 'vitest';
import { KEYBOARD_RANGES, isBlackKey, noteName, parseNote } from './notes';

describe('noteName', () => {
  it('nombra el Do central como Do4', () => {
    expect(noteName(60)).toBe('Do4');
    expect(noteName(60, 'abc')).toBe('C4');
  });

  it('usa sostenidos y la octava científica', () => {
    expect(noteName(61)).toBe('Do♯4');
    expect(noteName(54)).toBe('Fa♯3');
    expect(noteName(59)).toBe('Si3');
  });

  it('nombra los extremos del teclado de 61 teclas', () => {
    expect(noteName(KEYBOARD_RANGES[61].low)).toBe('Do2');
    expect(noteName(KEYBOARD_RANGES[61].high)).toBe('Do7');
  });

  it('puede omitir la octava', () => {
    expect(noteName(67, 'do-re-mi', false)).toBe('Sol');
  });
});

describe('isBlackKey', () => {
  it('distingue teclas negras y blancas', () => {
    expect([60, 61, 62, 63, 64, 65, 66].map(isBlackKey)).toEqual([false, true, false, true, false, false, true]);
  });
});

describe('parseNote', () => {
  it('lee las notas como se escriben en las lecciones', () => {
    expect(parseNote('C4')).toBe(60);
    expect(parseNote('F#4')).toBe(66);
    expect(parseNote('Bb3')).toBe(58);
    expect(parseNote('A0')).toBe(21);
    expect(parseNote('C8')).toBe(108);
  });

  it('devuelve null si el texto no es una nota', () => {
    expect(parseNote('H2')).toBeNull();
    expect(parseNote('C')).toBeNull();
  });
});
