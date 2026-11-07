import { describe, expect, it } from 'vitest';
import { CHORD_WINDOW_MS, addNote, figureFor, isSharp, rhythmFor, splitByClef, vexKey, type Chord } from './liveNotes';
import { continuesTie, osmdPitchToMidi } from './osmdNotes';

describe('continuesTie', () => {
  it('una nota sin ligadura se toca', () => {
    expect(continuesTie({})).toBe(false);
  });

  it('la primera nota de la ligadura se toca y la siguiente sigue sonando', () => {
    const first: { NoteTie?: { StartNote: unknown } } = {};
    const tie = { StartNote: first };
    first.NoteTie = tie;
    expect(continuesTie(first)).toBe(false);
    expect(continuesTie({ NoteTie: tie })).toBe(true);
  });
});

describe('addNote', () => {
  it('une en un acorde las notas que llegan casi juntas', () => {
    let chords: Chord[] = [];
    chords = addNote(chords, 64, 1000, 1);
    chords = addNote(chords, 60, 1003, 2);
    chords = addNote(chords, 67, 1000 + CHORD_WINDOW_MS, 3);
    expect(chords).toEqual([{ id: 1, t: 1000, midis: [60, 64, 67] }]);
  });

  it('abre un acorde nuevo cuando pasa la ventana', () => {
    let chords: Chord[] = [];
    chords = addNote(chords, 60, 1000, 1);
    chords = addNote(chords, 62, 1200, 2);
    expect(chords.map((chord) => chord.midis)).toEqual([[60], [62]]);
  });

  it('guarda solo los últimos acordes', () => {
    let chords: Chord[] = [];
    for (let i = 0; i < 20; i++) chords = addNote(chords, 60 + i, i * 500, i, 16);
    expect(chords).toHaveLength(16);
    expect(chords[0].midis).toEqual([64]);
  });
});

describe('splitByClef', () => {
  it('pone el Do central y lo de arriba en clave de Sol', () => {
    expect(splitByClef([48, 59, 60, 72])).toEqual({ treble: [60, 72], bass: [48, 59] });
  });
});

describe('vexKey e isSharp', () => {
  it('traduce al formato de VexFlow', () => {
    expect(vexKey(60)).toBe('c/4');
    expect(vexKey(61)).toBe('c#/4');
    expect(vexKey(36)).toBe('c/2');
    expect(isSharp(61)).toBe(true);
    expect(isSharp(62)).toBe(false);
  });
});

describe('osmdPitchToMidi', () => {
  it('corrige el desfase de octava de OSMD', () => {
    expect(osmdPitchToMidi(1, 0, 0)).toBe(60); // Do4 en MusicXML = octava 1 en OSMD
    expect(osmdPitchToMidi(1, 7, 0)).toBe(67); // Sol4
    expect(osmdPitchToMidi(0, 5, 1)).toBe(54); // Fa♯3
  });
});

describe('ritmo del modo libre (cuantización)', () => {
  // A 60 BPM una negra dura 1000 ms; el metrónomo empezó en t = 10000
  const START = 10_000;
  const at = (times: number[]): Chord[] => times.map((t, i) => ({ id: i, t, midis: [60] }));

  it('mide cada nota hasta la siguiente, en negras', () => {
    expect(rhythmFor(at([10_000, 11_000, 13_000, 13_500]), START, 60)).toEqual([1, 2, 0.5, 1]);
  });

  it('redondea a la corchea más cercana lo que se tocó un poco antes o después', () => {
    // 1.12 negras después del clic → 1; 2.3 → 2.5
    expect(rhythmFor(at([10_080, 11_200, 12_300, 13_000]), START, 60)).toEqual([1, 1.5, 0.5, 1]);
  });

  it('dos notas en el mismo punto de la rejilla duran una corchea, y nada pasa de una redonda', () => {
    expect(rhythmFor(at([10_000, 10_150, 20_000]), START, 60)).toEqual([0.5, 4, 1]);
  });

  it('el último acorde se dibuja como negra hasta que llegue otro', () => {
    expect(rhythmFor(at([12_000]), START, 60)).toEqual([1]);
    expect(rhythmFor([], START, 60)).toEqual([]);
  });

  it('respeta el tempo', () => {
    // A 120 BPM, 1000 ms son dos negras
    expect(rhythmFor(at([10_000, 11_000, 11_250]), START, 120)).toEqual([2, 0.5, 1]);
  });

  it('elige la figura más larga que no se pasa', () => {
    expect(figureFor(4)).toEqual({ beats: 4, duration: 'w', dots: 0 });
    expect(figureFor(3)).toMatchObject({ duration: 'h', dots: 1 });
    expect(figureFor(2.5)).toMatchObject({ duration: 'h', dots: 0 });
    expect(figureFor(1.5)).toMatchObject({ duration: 'q', dots: 1 });
    expect(figureFor(1)).toMatchObject({ duration: 'q', dots: 0 });
    expect(figureFor(0.5)).toMatchObject({ duration: '8' });
    expect(figureFor(0.25)).toMatchObject({ duration: '8' });
  });
});
