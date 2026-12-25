import { describe, expect, it } from 'vitest';
import type { Attempt } from '../progress/db';
import type { ExpectedNote, Measure } from '../score/timeline';
import { countNote, hardMeasures, hardSpots, hardSteps, isMostlyHard, measureAt, nameMeasures, tallyScores, type Tally } from './hardSpots';
import { planRun } from './session';

const NOW = new Date(2026, 11, 24, 12).getTime();
const DAY = 86_400_000;
const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8];

/** Un intento de hace `ago` días con el resultado de cada compás. */
const attempt = (ago: number, scores: Record<number, number | null>, more: Partial<Attempt> = {}): Attempt => ({
  perfilId: 1, partituraId: 'x', fecha: NOW - ago * DAY, bpm: 72, modo: 'tiempo', manos: 'both', completa: false, cancion: true, precision: 1, estrellas: 3,
  numeros: Object.keys(scores).map(Number), compases: Object.values(scores), ...more,
});
const names = (attempts: Attempt[], numbers = NUMBERS) => hardMeasures(attempts, numbers, NOW).map((measure) => measure.number);

describe('compases difíciles', () => {
  it('entra con un intento malo y sale con dos buenos seguidos', () => {
    const bad = attempt(5, { 3: 0.5 });
    expect(names([bad])).toEqual([3]);
    expect(names([attempt(4, { 3: 1 }), bad])).toEqual([3]);
    expect(names([bad, attempt(3, { 3: 1 }), attempt(4, { 3: 0.8 })])).toEqual([]);
    expect(names([bad, attempt(3, { 3: 1 }), attempt(4, { 3: 1 }), attempt(1, { 3: 0.2 })])).toEqual([3]);
  });

  it('primero los que más veces fallan y, entre iguales, el de menor resultado', () => {
    const list = hardMeasures([attempt(1, { 1: 0.7, 2: 0.4, 3: 0.6 }), attempt(2, { 1: 0.7, 2: 1, 3: 1 })], NUMBERS, NOW);
    expect(list.map(({ number, fails, tries }) => [number, fails, tries])).toEqual([[1, 2, 2], [2, 1, 2], [3, 1, 2]]);
  });

  it('quedarse en blanco cuenta como fallo aunque el resto del compás saliera bien', () => {
    expect(names([attempt(1, { 4: 0.9 }, { blancos: [4] })])).toEqual([4]);
  });

  it('no mira compases sin notas, intentos viejos ni compases que ya no existen', () => {
    expect(names([attempt(1, { 2: null }), attempt(31, { 3: 0 }), attempt(1, { 20: 0 })])).toEqual([]);
  });

  it('de los intentos de antes solo entiende los de la pieza completa', () => {
    const scores = [1, 1, 0, 1, 1, 1, 1, 1];
    const old = { numeros: undefined, compases: scores };
    expect(names([attempt(1, {}, { ...old, completa: true })])).toEqual([3]);
    expect(names([attempt(1, {}, old)])).toEqual([]);
    // La canción se corrigió y ahora tiene otro número de compases
    expect(names([attempt(1, {}, { ...old, completa: true })], NUMBERS.slice(1))).toEqual([]);
  });

  it('recuerda con qué mano se falló la última vez', () => {
    expect(hardMeasures([attempt(1, { 3: 0 }, { manos: 'left' }), attempt(2, { 3: 0 })], NUMBERS, NOW)[0].hands).toBe('left');
  });

  it('casi toda la canción: más de la mitad, si no es muy corta', () => {
    const many = (count: number) => hardMeasures([attempt(1, Object.fromEntries(NUMBERS.slice(0, count).map((n) => [n, 0])))], NUMBERS, NOW);
    expect(isMostlyHard(many(5), NUMBERS)).toBe(true);
    expect(isMostlyHard(many(4), NUMBERS)).toBe(false);
  });
});

describe('práctica corta', () => {
  const spots = (scores: Record<number, number>, numbers = NUMBERS) =>
    hardSpots(hardMeasures([attempt(1, scores)], numbers, NOW), numbers).map((spot) => [spot.hard.map((measure) => measure.number), spot.from, spot.to]);

  it('el compás anterior, el difícil y el siguiente, sin salirse de la canción', () => {
    expect(spots({ 5: 0 })).toEqual([[[5], 4, 6]]);
    expect(spots({ 1: 0 })).toEqual([[[1], 1, 2]]);
    expect(spots({ 8: 0 })).toEqual([[[8], 7, 8]]);
    // Empieza en anacrusa: el vecino es el que sigue en la partitura, no el número que sigue
    expect(spots({ 0: 0 }, [0, 1, 2])).toEqual([[[0], 0, 1]]);
  });

  it('junta los seguidos, empieza por el más difícil y se queda con tres', () => {
    expect(spots({ 2: 0.5, 3: 0.4, 7: 0.1 })).toEqual([[[7], 6, 8], [[2, 3], 1, 4]]);
    expect(spots({ 1: 0.7, 3: 0.1, 5: 0.2, 8: 0.3 }).map(([hard]) => hard)).toEqual([[3], [5], [8]]);
  });

  it('cada tramo: a mi ritmo, despacio y a su velocidad', () => {
    const steps = hardSteps(hardSpots(hardMeasures([attempt(1, { 2: 0, 6: 0 })], NUMBERS, NOW), NUMBERS));
    expect(steps.map((step) => `${step.spot} ${step.mode} ${step.speed}`)).toEqual(['0 espera 100', '0 tiempo 70', '0 tiempo 100', '1 espera 100', '1 tiempo 70', '1 tiempo 100']);
  });

  it('nombra los compases', () => {
    expect([[5], [5, 6], [5, 6, 7]].map(nameMeasures)).toEqual(['el compás 5', 'los compases 5 y 6', 'los compases 5, 6 y 7']);
  });
});

describe('resultado por compás en A mi ritmo', () => {
  const measures: Measure[] = [1, 2, 3].map((number) => ({ number, startBeats: (number - 1) * 4, beats: 4 }) as Measure);
  const notes = [0, 4, 8].map((startBeats) => ({ midi: 60, startBeats, durationBeats: 4, hand: 'right' }) as ExpectedNote);
  const count = (list: [number, boolean][]) => list.reduce<Tally>((tally, [measure, ok]) => countNote(tally, measure, ok), {});

  it('aciertos entre intentos, y sin dato donde no se tocó', () => {
    const plan = planRun(notes, measures, { from: 1, to: 3, hands: 'both' });
    expect([0, 3.9, 4, 11].map((beat) => measureAt(plan, beat))).toEqual([1, 1, 2, 3]);
    expect(tallyScores(count([[1, true], [2, false], [2, true]]), plan)).toEqual({ numeros: [1, 2, 3], compases: [1, 0.5, null] });
  });

  it('la entrada no se guarda', () => {
    const plan = planRun(notes, measures, { from: 1, to: 2, hands: 'both', newFrom: 2 });
    expect(tallyScores(count([[2, true]]), plan)).toEqual({ numeros: [2], compases: [1] });
  });
});
