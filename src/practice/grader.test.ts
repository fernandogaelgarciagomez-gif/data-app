// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTimeline, type ExpectedNote } from '../score/timeline';
import { gradePerformance, starsFor, windowsFor, type PlayedNote } from './grader';

const oda = parseTimeline(readFileSync(join(__dirname, '../../public/contenido/partituras/oda-alegria-facil.musicxml'), 'utf8'));
const BPM = 60; // 1 negra = 1000 ms
const START = 10_000;

/** Toca la partitura "perfecta", con un desplazamiento opcional en ms. */
const perform = (notes: ExpectedNote[], shiftMs = 0, bpm = BPM): PlayedNote[] =>
  notes.map((note) => ({ midi: note.midi, t: START + note.startBeats * (60000 / bpm) + shiftMs }));

const chord = (start: number, midis: number[]): ExpectedNote[] =>
  midis.map((midi, i) => ({ id: `c${i}`, midi, startBeats: start, durationBeats: 1, hand: 'right', measure: 1, chordId: 'a' }));

describe('gradePerformance', () => {
  it('da 100 % y 3 estrellas a una ejecución perfecta', () => {
    const result = gradePerformance(oda, perform(oda), { bpm: BPM, startMs: START });
    expect(result.precision).toBe(1);
    expect(result.stars).toBe(3);
    expect(result.counts).toEqual({ onTime: 30, late: 0, wrong: 0, missed: 0, extra: 0 });
  });

  it('a 50 ms de desfase todo sigue a tiempo para un principiante', () => {
    expect(gradePerformance(oda, perform(oda, 50), { bpm: BPM, startMs: START }).counts.onTime).toBe(30);
  });

  it('a 150 ms de desfase todo sale fuera de tiempo (amarillo) para un principiante', () => {
    const result = gradePerformance(oda, perform(oda, 150), { bpm: BPM, startMs: START });
    expect(result.counts.late).toBe(30);
    expect(result.precision).toBe(0.5);
    expect(result.passed).toBe(false);
  });

  it('a 300 ms de desfase las notas no cuentan: omitidas y extras', () => {
    const result = gradePerformance(oda, perform(oda, 300), { bpm: BPM, startMs: START });
    expect(result.counts.onTime + result.counts.late).toBe(0);
    expect(result.precision).toBe(0);
  });

  it('el nivel avanzado es más estricto', () => {
    expect(gradePerformance(oda, perform(oda, 50), { bpm: BPM, startMs: START, level: 'advanced' }).counts.late).toBe(30);
  });

  it('resta la latencia calibrada antes de calificar', () => {
    const result = gradePerformance(oda, perform(oda, 150), { bpm: BPM, startMs: START, latencyMs: 150 });
    expect(result.counts.onTime).toBe(30);
  });

  it('cuenta las notas omitidas', () => {
    const played = perform(oda).filter((_, i) => i % 10 !== 0); // faltan 3
    const result = gradePerformance(oda, played, { bpm: BPM, startMs: START });
    expect(result.counts.missed).toBe(3);
    expect(result.precision).toBeCloseTo(27 / 30);
  });

  it('las notas extra restan 0.25 cada una', () => {
    const played = [...perform(oda), { midi: 90, t: START + 500 }, { midi: 91, t: START + 2500 }];
    const result = gradePerformance(oda, played, { bpm: BPM, startMs: START });
    expect(result.counts.extra).toBe(2);
    expect(result.precision).toBeCloseTo((30 - 0.5) / 30);
  });

  it('marca la nota equivocada y la cuenta como correcta si se corrige a tiempo', () => {
    const notes = oda.slice(0, 2); // Mi4, Mi4
    const wrong = gradePerformance(notes, [{ midi: 62, t: START }, { midi: 64, t: START + 1000 }], { bpm: BPM, startMs: START });
    expect(wrong.notes[0]).toMatchObject({ verdict: 'wrong', playedMidi: 62 });

    const corrected = gradePerformance(
      notes,
      [{ midi: 62, t: START }, { midi: 64, t: START + 60 }, { midi: 64, t: START + 1000 }],
      { bpm: BPM, startMs: START },
    );
    expect(corrected.notes[0].verdict).toBe('on-time');
    expect(corrected.counts.extra).toBe(1);
  });

  it('acepta un acorde tocado con 60 ms de dispersión', () => {
    const notes = chord(0, [60, 64, 67]);
    const played = [{ midi: 60, t: START }, { midi: 64, t: START + 30 }, { midi: 67, t: START + 60 }];
    expect(gradePerformance(notes, played, { bpm: BPM, startMs: START }).counts.onTime).toBe(3);
  });

  it('un acorde con más de 80 ms de dispersión sale fuera de tiempo', () => {
    const notes = chord(0, [60, 64, 67]);
    const played = [{ midi: 60, t: START - 45 }, { midi: 64, t: START }, { midi: 67, t: START + 50 }];
    const result = gradePerformance(notes, played, { bpm: BPM, startMs: START });
    expect(result.counts.late).toBe(3);
  });

  it('funciona igual a otro tempo', () => {
    const result = gradePerformance(oda, perform(oda, 0, 120), { bpm: 120, startMs: START });
    expect(result.precision).toBe(1);
  });
});

describe('windowsFor y starsFor', () => {
  it('agranda las ventanas a menos de 60 BPM, hasta ×1.5', () => {
    expect(windowsFor('beginner', 60)).toEqual({ onTime: 100, late: 250 });
    expect(windowsFor('beginner', 48)).toEqual({ onTime: 125, late: 312.5 });
    expect(windowsFor('beginner', 30)).toEqual({ onTime: 150, late: 375 });
  });

  it('da estrellas en 60, 80 y 95 %', () => {
    expect([0.59, 0.6, 0.8, 0.95].map(starsFor)).toEqual([0, 1, 2, 3]);
  });
});
