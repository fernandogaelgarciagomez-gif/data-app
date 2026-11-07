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

  it('piano solo: una nota que se suelta un poco antes de la siguiente queda con su valor completo', () => {
    // Redondas del bajo y negras arriba, todas un 4 % más cortas (como en un video): 3.84 tiempos no es 3¾
    const beat = 0.5;
    const notes: HeardNote[] = [
      ...[48, 43].map((midi, i) => ({ start: i * 4 * beat, duration: 4 * beat * 0.96, midi, amplitude: 1 })),
      ...[64, 65, 67, 64, 62, 60, 62, 64].map((midi, i) => ({ start: i * beat, duration: beat * 0.96, midi, amplitude: 1 })),
    ];
    const result = arrange(notes, { title: 'Valores', kind: 'piano', level: 'completo', simplify: false, bpm: 120, exact: true });
    expect(result.model.left.map((event) => event.duration)).toEqual([4, 4]);
    expect(result.model.right.map((event) => event.duration)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it('piano solo: un silencio de verdad no se rellena', () => {
    const notes: HeardNote[] = [
      { start: 0, duration: 0.5, midi: 64, amplitude: 1 },
      { start: 1, duration: 0.5, midi: 65, amplitude: 1 },
    ];
    const result = arrange(notes, { title: 'Silencio', kind: 'piano', level: 'completo', simplify: false, bpm: 120, exact: true });
    expect(result.model.right.map((event) => [event.start, event.duration])).toEqual([
      [0, 1],
      [2, 1],
    ]);
  });

  it('notas exactas (de un video): dos iguales seguidas con un hueco muy chico siguen siendo dos', () => {
    const notes: HeardNote[] = [
      { start: 0, duration: 0.22, midi: 69, amplitude: 1 },
      { start: 0.24, duration: 0.22, midi: 69, amplitude: 1 },
      { start: 0.5, duration: 0.45, midi: 72, amplitude: 1 },
    ];
    const exact = arrange(notes, { title: 'Repetidas', kind: 'piano', level: 'completo', simplify: false, bpm: 120, exact: true });
    expect(exact.model.right.flatMap((event) => event.midis)).toEqual([69, 69, 72]);
    // Escuchadas en un audio sí se unen: Basic Pitch suele partir una nota larga en dos
    const heard = arrange(notes.map((note, i) => (i === 1 ? { ...note, start: 0.225 } : note)), { title: 'Audio', kind: 'piano', level: 'completo', simplify: false, bpm: 120 });
    expect(heard.model.right.flatMap((event) => event.midis)).toEqual([69, 72]);
  });

  it('notas exactas: el tempo con decimales deja cada nota en su lugar aunque la pieza dure minutos', () => {
    // 132 BPM durante 100 s: con 133, la rejilla se correría medio tiempo y saldrían negras con puntillo
    const beat = 60 / 132;
    const notes: HeardNote[] = [];
    for (let bar = 0; bar < 54; bar++) {
      notes.push({ start: 1 + bar * 4 * beat, duration: 4 * beat * 0.95, midi: 48 + (bar % 5), amplitude: 1, hand: 'left' });
      [0, 1, 1.5, 2, 3].forEach((at, i) => notes.push({ start: 1 + (bar * 4 + at) * beat, duration: (i === 1 || i === 2 ? 0.5 : 1) * beat * 0.95, midi: 72 + i, amplitude: 1, hand: 'right' }));
    }
    const result = arrange(notes, { title: 'Largo', kind: 'piano', level: 'completo', simplify: false, bpm: 133, exact: true });
    expect(result.bpm).toBe(132);
    expect(result.model.right.every((event) => (event.start * 2) % 1 === 0)).toBe(true);
    expect(result.model.left.every((event) => event.start % 4 === 0 && event.duration === 4)).toBe(true);
  });

  it('notas exactas: el compás empieza donde caen las notas largas del bajo, con la melodía de antes como anacrusa', () => {
    const beat = 0.5;
    const notes: HeardNote[] = [{ start: 0.5, duration: 0.45, midi: 67, amplitude: 1 }];
    for (let bar = 0; bar < 4; bar++) {
      notes.push({ start: 1 + bar * 4 * beat, duration: 4 * beat * 0.95, midi: 43, amplitude: 1 });
      for (let i = 0; i < 4; i++) notes.push({ start: 1 + (bar * 4 + i) * beat, duration: beat * 0.95, midi: 72 + i, amplitude: 1 });
    }
    const result = arrange(notes, { title: 'Anacrusa', kind: 'piano', level: 'completo', simplify: false, bpm: 120, exact: true });
    expect(result.model.left.map((event) => event.start % 4)).toEqual([0, 0, 0, 0]);
    expect(result.model.right[0].start % 4).toBe(3);
  });

  it('notas exactas: los tresillos se escriben como tresillos, y lo de alrededor sigue en corcheas', () => {
    const beat = 0.5;
    // Compás 1: negras; compás 2: tresillo de negras en los tiempos 1–2 y corcheas en 3–4 (con un temblor de 15 ms)
    const at = [0, 1, 2, 3, 4, 4 + 2 / 3, 4 + 4 / 3, 6, 6.5, 7, 7.5];
    const notes: HeardNote[] = at.map((b, i) => ({ start: 1 + b * beat + (i % 2 ? 0.015 : -0.01), duration: 0.2, midi: 72 + (i % 5), amplitude: 1, hand: 'right' }));
    notes.push(...[0, 4].map((b) => ({ start: 1 + b * beat, duration: 4 * beat * 0.95, midi: 48, amplitude: 1, hand: 'left' as const })));
    const result = arrange(notes, { title: 'Tresillos', kind: 'piano', level: 'completo', simplify: false, bpm: 120, exact: true });
    const starts = result.model.right.map((event) => Math.round(event.start * 12) / 12);
    at.forEach((b, i) => expect(starts[i], `nota ${i + 1}`).toBeCloseTo(b, 6));
    // Y se escribe con su marca de tresillo, y al leerla de vuelta cada nota está en su lugar
    const xml = toMusicXml(result.model);
    expect(xml).toContain('<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>');
    expect(xml).toContain('<tuplet type="start" bracket="yes"/>');
    const back = parseScore(xml).notes.filter((note) => note.hand === 'right').map((note) => note.startBeats);
    at.forEach((b, i) => expect(back[i], `nota ${i + 1} al leerla`).toBeCloseTo(b, 6));
  });

  it('piano solo: la mano que trae cada nota manda sobre la altura', () => {
    const notes: HeardNote[] = [
      { start: 0, duration: 1, midi: 62, amplitude: 1, hand: 'left' },
      { start: 0, duration: 0.5, midi: 57, amplitude: 1, hand: 'right' },
      { start: 0.5, duration: 0.5, midi: 72, amplitude: 1 },
    ];
    const result = arrange(notes, { title: 'Manos', kind: 'piano', level: 'completo', simplify: false, bpm: 120, exact: true });
    expect(result.model.left.flatMap((event) => event.midis)).toEqual([62]);
    expect(result.model.right.flatMap((event) => event.midis)).toEqual([57, 72]);
  });
});
