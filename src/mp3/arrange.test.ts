import { describe, expect, it } from 'vitest';
import { parseScore } from '../score/timeline';
import { toMusicXml } from '../import/model';
import { arrange, cleanNotes, estimateKey, estimateTempo, extractMelody, keyFifths, simplifyShift, type HeardNote } from './arrange';

/** Una canción inventada: melodía en negras a `bpm` sobre acordes de blanca redonda por compás (4/4). */
function song(bpm: number, melody: number[], chords: number[][], start = 0.5): HeardNote[] {
  const beat = 60 / bpm;
  const notes: HeardNote[] = melody.map((midi, i) => ({ start: start + i * beat, duration: beat * 0.9, midi, amplitude: 0.8 }));
  chords.forEach((chord, bar) => chord.forEach((midi) => notes.push({ start: start + bar * 4 * beat, duration: beat * 3.9, midi, amplitude: 0.6 })));
  return notes;
}

// Sol mayor: G D Em C, dos vueltas
const G = [43, 55, 59, 62];
const D = [38, 54, 57, 62];
const Em = [40, 55, 59, 64];
const C = [36, 55, 60, 64];
const MELODY = [74, 71, 71, 72, 69, 66, 67, 69, 71, 71, 67, 71, 72, 72, 76, 74];
const SONG = song(90, [...MELODY, ...MELODY], [G, D, Em, C, G, D, Em, C]);

describe('MP3 a piano', () => {
  it('limpia notas cortas y débiles, y une la misma nota repetida sin hueco', () => {
    const cleaned = cleanNotes([
      { start: 0, duration: 0.05, midi: 60, amplitude: 0.9 },
      { start: 0, duration: 0.5, midi: 62, amplitude: 0.1 },
      { start: 1, duration: 0.5, midi: 64, amplitude: 0.8 },
      { start: 1.51, duration: 0.5, midi: 64, amplitude: 0.8 },
    ]);
    expect(cleaned).toHaveLength(1);
    expect(cleaned[0]).toMatchObject({ start: 1, midi: 64 });
    expect(cleaned[0].duration).toBeCloseTo(1.01);
  });

  it('encuentra el tempo y el primer tiempo', () => {
    const tempo = estimateTempo(SONG);
    expect(Math.abs(tempo.bpm - 90)).toBeLessThanOrEqual(2);
    expect(Math.abs(tempo.offset - 0.5)).toBeLessThan(0.05);
  });

  it('encuentra la tonalidad y su armadura', () => {
    const key = estimateKey(SONG);
    expect(key).toEqual({ tonic: 7, mode: 'major' });
    expect(keyFifths(key)).toBe(1);
    expect(keyFifths({ tonic: 9, mode: 'minor' })).toBe(0);
    expect(keyFifths({ tonic: 2, mode: 'minor' })).toBe(-1);
  });

  it('lleva una tonalidad difícil a Do, Sol o Fa (o La, Mi o Re menor)', () => {
    expect(simplifyShift({ tonic: 7, mode: 'major' })).toBe(0);
    expect(simplifyShift({ tonic: 1, mode: 'major' })).toBe(-1);
    expect(simplifyShift({ tonic: 3, mode: 'major' })).toBe(2);
    expect(simplifyShift({ tonic: 0, mode: 'minor' })).toBe(2);
  });

  it('la melodía es la voz más aguda, sin notas encimadas', () => {
    const melody = extractMelody([
      { midi: 72, start: 0, duration: 1, weight: 1 },
      { midi: 64, start: 0, duration: 4, weight: 1 },
      { midi: 74, start: 1, duration: 2, weight: 1 },
      { midi: 76, start: 2, duration: 1, weight: 1 },
    ]);
    expect(melody.map((note) => [note.midi, note.start, note.duration])).toEqual([
      [72, 0, 1],
      [74, 1, 1],
      [76, 2, 1],
    ]);
  });

  it('llena los huecos cortos de la melodía para que el ritmo no salga entrecortado', () => {
    const melody = extractMelody([
      { midi: 72, start: 0, duration: 0.5, weight: 1 },
      { midi: 74, start: 1, duration: 0.5, weight: 1 },
      { midi: 76, start: 3, duration: 1, weight: 1 },
    ]);
    expect(melody.map((note) => note.duration)).toEqual([1, 0.5, 1]);
  });

  it('arregla la canción en nivel fácil: melodía y fundamental por compás', () => {
    const result = arrange(SONG, { title: 'Prueba', kind: 'voz', level: 'facil', simplify: false });
    expect(result.beats).toBe(4);
    expect(result.key).toEqual({ tonic: 7, mode: 'major' });
    expect(result.chords.slice(0, 4)).toEqual(['G', 'D', 'Em', 'C']);
    expect(result.model.right.every((event) => event.midis.length === 1 && event.midis[0] >= 60 && event.midis[0] <= 79)).toBe(true);
    expect(result.model.left.slice(0, 4).map((event) => event.midis)).toEqual([[55], [50], [52], [48]]);
    // La partitura se puede leer y practicar
    const parsed = parseScore(toMusicXml(result.model));
    expect(parsed.notes.length).toBeGreaterThan(30);
  });

  it('nivel medio con acordes en bloque y completo con bajo Alberti', () => {
    const medio = arrange(SONG, { title: 'Prueba', kind: 'voz', level: 'medio', simplify: false });
    expect(medio.model.left[0].midis).toEqual([50, 55, 59]);
    const completo = arrange(SONG, { title: 'Prueba', kind: 'voz', level: 'completo', simplify: false });
    expect(completo.model.left.slice(0, 4).map((event) => event.midis[0])).toEqual([55, 62, 59, 62]);
  });

  it('simplificar transporta la tonalidad y la armadura', () => {
    const result = arrange(SONG, { title: 'Prueba', kind: 'voz', level: 'facil', simplify: true });
    expect(result.shift).toBe(0); // Sol mayor ya es sencilla
    const inEb = arrange(
      SONG.map((note) => ({ ...note, midi: note.midi - 4 })),
      { title: 'Prueba', kind: 'voz', level: 'facil', simplify: true },
    );
    // Mi♭ mayor → Fa mayor, lo más cerca
    expect(inEb.shift).toBe(2);
    expect(inEb.model.fifths).toBe(-1);
  });

  it('piano solo conserva todas las notas en dos manos', () => {
    const result = arrange(SONG, { title: 'Prueba', kind: 'piano', level: 'medio', simplify: false });
    expect(result.model.right.length).toBeGreaterThan(20);
    expect(result.model.left.some((event) => event.midis.some((midi) => midi < 60))).toBe(true);
  });
});
