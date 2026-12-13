import { describe, expect, it } from 'vitest';
import type { ExpectedNote, Hand } from '../score/timeline';
import { DRILL_ROUNDS, drillTurns, hardMoves, MAX_MOVES, moveText } from './moves';
import { parseBpm } from './session';

/** Una mano que toca `spots`, uno por negra, en compases de 4/4. */
const line = (spots: number[][], hand: Hand = 'left'): ExpectedNote[] =>
  spots.flatMap((notes, beat) => notes.map((midi) => ({ id: `${hand}${beat}-${midi}`, midi, startBeats: beat, durationBeats: 1, hand, measure: Math.floor(beat / 4) + 1 })));

const C = [48, 52, 55];
const G = [43, 47, 50];
const F = [53, 57, 60];

describe('cambios de posición', () => {
  it('encuentra los cambios de acorde y dice en qué compás caen', () => {
    const moves = hardMoves(line([C, C, C, C, G, G, G, G]), 'left', 0, 8);
    expect(moves).toEqual([{ hand: 'left', from: { notes: C, measure: 1 }, to: { notes: G, measure: 2 }, kind: 'acorde', shift: -5 }]);
    expect(moveText(moves[0])).toBe('cambia de acorde');
  });

  it('reconoce la melodía que sube una octava y el salto', () => {
    const [octave] = hardMoves(line([[64], [76]], 'right'), 'right', 0, 2);
    expect(moveText(octave)).toBe('sube una octava');
    const [jump] = hardMoves(line([[64], [48]], 'right'), 'right', 0, 2);
    expect(moveText(jump)).toBe('baja con un salto');
  });

  it('una melodía por grados no tiene nada que ensayar, ni un acorde al que solo se le mueve una nota', () => {
    expect(hardMoves(line([[60], [62], [64], [67]], 'right'), 'right', 0, 4)).toEqual([]);
    expect(hardMoves(line([[48, 52, 55], [48, 52, 57]]), 'left', 0, 2)).toEqual([]);
  });

  it('incluye el cambio que llega desde el tramo anterior, pero no los de después', () => {
    const notes = line([C, C, C, C, G, G, G, G, F]);
    expect(hardMoves(notes, 'left', 4, 8).map((move) => [move.from.measure, move.to.measure])).toEqual([[1, 2]]);
  });

  it('no repite el mismo cambio y se queda con los más difíciles, en orden', () => {
    expect(hardMoves(line([C, G, C, G, C, G]), 'left', 0, 6)).toHaveLength(2);
    const many = hardMoves(line([C, G, F, [36, 40, 43], C]), 'left', 0, 5);
    expect(many).toHaveLength(MAX_MOVES);
    expect(many.map((move) => move.from.notes)).toEqual([F, [36, 40, 43]]);
  });

  it('no mezcla las manos', () => {
    expect(hardMoves([...line([C, C]), ...line([[60], [84]], 'right')], 'left', 0, 2)).toEqual([]);
  });

  it('el ensayo acorta la pausa y termina sin ver las teclas', () => {
    const turns = drillTurns(hardMoves(line([C, G]), 'left', 0, 2));
    expect(turns).toHaveLength(DRILL_ROUNDS.length * 2);
    expect(turns.map((turn) => turn.pauseMs)).toEqual([0, 2000, 0, 1000, 0, 0, 0, 0]);
    expect(turns.map((turn) => turn.shown)).toEqual([true, true, true, true, true, true, false, false]);
  });
});

describe('BPM escritos', () => {
  it('se quedan dentro de lo que se puede tocar', () => {
    expect([parseBpm('72'), parseBpm('72.4'), parseBpm('5'), parseBpm('999')]).toEqual([72, 72, 30, 240]);
    expect([parseBpm(''), parseBpm('  '), parseBpm('rápido')]).toEqual([null, null, null]);
  });
});
