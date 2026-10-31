import { describe, expect, it } from 'vitest';
import { chordRound, echoNote, intervalRound, melodyRound, nextMelodyLength, INTERVAL_SETS } from './ear';
import { readingNotes, readingStats, staffNote } from './reading';

/** Números "al azar" fijos para que las pruebas siempre den lo mismo. */
const sequence = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('entrenamiento auditivo', () => {
  it('arma un intervalo hacia arriba desde una nota de Do4 a Sol4', () => {
    const round = intervalRound(INTERVAL_SETS.basico, sequence(0, 0.6));
    expect(round).toEqual({ midis: [60, 67], answer: '5J' });
  });

  it('arma una tríada mayor o menor en estado fundamental', () => {
    expect(chordRound(['major', 'minor'], sequence(0.9, 0.5))).toEqual({ midis: [64, 67, 71], answer: 'minor' });
  });

  it('las melodías no repiten la misma nota dos veces seguidas', () => {
    const melody = melodyRound(8);
    expect(melody).toHaveLength(8);
    melody.slice(1).forEach((midi, i) => expect(midi).not.toBe(melody[i]));
  });

  it('revisa la melodía repetida nota por nota', () => {
    const melody = [60, 64, 62];
    expect(echoNote(melody, 0, 60)).toEqual({ index: 1, outcome: 'progress' });
    expect(echoNote(melody, 1, 65)).toEqual({ index: 0, outcome: 'wrong' });
    expect(echoNote(melody, 2, 62)).toEqual({ index: 3, outcome: 'done' });
  });

  it('el largo de la melodía crece al acertar y baja al fallar, entre 3 y 8', () => {
    expect(nextMelodyLength(3, true)).toBe(4);
    expect(nextMelodyLength(3, false)).toBe(3);
    expect(nextMelodyLength(8, true)).toBe(8);
  });
});

describe('lectura a primera vista', () => {
  it('usa solo teclas blancas del rango', () => {
    expect(readingNotes('sol', 'posicion')).toEqual([60, 62, 64, 65, 67]);
    expect(readingNotes('fa', 'amplio')[0]).toBe(40);
    expect(staffNote(64)).toBe('E4/w');
  });

  it('pone primero las notas con más errores y después las más lentas', () => {
    const stats = readingStats([
      { midi: 60, ms: 900, ok: true },
      { midi: 62, ms: 2500, ok: true },
      { midi: 64, ms: 0, ok: false },
      { midi: 64, ms: 1200, ok: true },
      { midi: 60, ms: 1100, ok: true },
    ]);
    expect(stats.map((stat) => stat.midi)).toEqual([64, 62, 60]);
    expect(stats.find((stat) => stat.midi === 60)).toMatchObject({ attempts: 2, errors: 0, averageMs: 1000 });
  });
});
