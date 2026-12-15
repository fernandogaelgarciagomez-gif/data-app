// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseScore } from '../score/timeline';
import { gradePerformance, type PlayedNote } from './grader';
import { describeSpan, handsIn, measureMap, nextSpeed, planRun, weakestSpan, type MeasureScore } from './session';

const read = (file: string) => readFileSync(join(__dirname, '../../public/contenido/partituras', file), 'utf8');
const oda = parseScore(read('oda-alegria-facil.musicxml'));
const dosManos = parseScore(read('u04-l04-dos-manos.musicxml'));

describe('planRun', () => {
  it('sin tramo elegido usa toda la partitura y ambas manos', () => {
    const plan = planRun(oda.notes, oda.measures, { from: 1, to: 8, hands: 'both' });
    expect(plan.expected).toHaveLength(30);
    expect(plan.offsetBeats).toBe(0);
    expect(plan.lengthBeats).toBe(32);
    expect(plan.accompaniment).toHaveLength(0);
  });

  it('un tramo empieza en 0 y solo trae las notas de esos compases', () => {
    const plan = planRun(oda.notes, oda.measures, { from: 3, to: 4, hands: 'both' });
    expect(plan.offsetBeats).toBe(8);
    expect(plan.lengthBeats).toBe(8);
    expect(plan.expected[0]).toMatchObject({ startBeats: 0, measure: 3 });
    expect(new Set(plan.expected.map((note) => note.measure))).toEqual(new Set([3, 4]));
  });

  it('acepta el tramo al revés (hasta antes que desde)', () => {
    expect(planRun(oda.notes, oda.measures, { from: 4, to: 3, hands: 'both' }).offsetBeats).toBe(8);
  });

  it('con una mano, la otra pasa a la app', () => {
    expect(handsIn(dosManos.notes)).toEqual(new Set(['right', 'left']));
    const plan = planRun(dosManos.notes, dosManos.measures, { from: 1, to: 99, hands: 'right' });
    expect(plan.expected.every((note) => note.hand === 'right')).toBe(true);
    expect(plan.accompaniment.length).toBeGreaterThan(0);
    expect(plan.accompaniment.every((note) => note.hand === 'left')).toBe(true);
  });
});

describe('planRun en una partitura de una sola mano', () => {
  // Un solo pentagrama en clave de Fa: la app lo lee como mano derecha, y las lecciones piden "izq"
  const izquierda = parseScore(read('u03-l02-izquierda-1.musicxml'));

  it('pedir la mano izquierda califica todas las notas y la app no toca ninguna', () => {
    const plan = planRun(izquierda.notes, izquierda.measures, { from: 1, to: 99, hands: 'left' });
    expect(plan.expected).toHaveLength(izquierda.notes.length);
    expect(plan.accompaniment).toHaveLength(0);
  });

  it('una pasada sin tocar nada ya no aprueba', () => {
    const plan = planRun(izquierda.notes, izquierda.measures, { from: 1, to: 99, hands: 'left' });
    expect(gradePerformance(plan.expected, [], { bpm: 60, startMs: 0 }).precision).toBe(0);
  });
});

describe('resultados', () => {
  const plan = planRun(oda.notes, oda.measures, { from: 1, to: 8, hands: 'both' });
  const START = 1000;
  const perfect = (): PlayedNote[] => plan.expected.map((note) => ({ midi: note.midi, t: START + note.startBeats * 1000 }));

  it('una ejecución perfecta deja todos los compases en 1 y sin sugerencia', () => {
    const result = gradePerformance(plan.expected, perfect(), { bpm: 60, startMs: START });
    const map = measureMap(result, plan.measures);
    expect(map).toHaveLength(8);
    expect(map.every((measure) => measure.score === 1)).toBe(true);
    expect(weakestSpan(map)).toBeNull();
  });

  it('saltarse el compás 5 lo marca en 0 y lo sugiere', () => {
    const played = perfect().filter((_, i) => plan.expected[i].measure !== 5);
    const map = measureMap(gradePerformance(plan.expected, played, { bpm: 60, startMs: START }), plan.measures);
    expect(map.find((measure) => measure.number === 5)?.score).toBe(0);
    expect(weakestSpan(map)).toEqual({ from: 5, to: 5 });
  });

  it('dos compases seguidos con fallas forman un tramo', () => {
    const map: MeasureScore[] = [
      { number: 1, notes: 4, score: 1 },
      { number: 2, notes: 4, score: 0.5 },
      { number: 3, notes: 4, score: 0.25 },
      { number: 4, notes: 4, score: 0.9 },
      { number: 5, notes: 0, score: null },
    ];
    expect(weakestSpan(map)).toEqual({ from: 2, to: 3 });
    expect(describeSpan({ from: 2, to: 3 })).toBe('los compases 2–3');
    expect(describeSpan({ from: 5, to: 5 })).toBe('el compás 5');
  });

  it('la subida automática sube 5 % con ≥ 90 % y no pasa del 100 %', () => {
    expect(nextSpeed(70, 0.92)).toBe(75);
    expect(nextSpeed(70, 0.85)).toBe(70);
    expect(nextSpeed(100, 1)).toBe(100);
    expect(nextSpeed(110, 1)).toBe(110);
  });
});

describe('parseScore', () => {
  it('lee los compases y la fracción de compás', () => {
    expect(oda.timeSignature).toEqual({ beats: 4, beatType: 4 });
    expect(oda.measures[1]).toEqual({ number: 2, startBeats: 4, beats: 4 });
    const vals = parseScore(read('u03-l04-mi-primer-vals.musicxml'));
    expect(vals.timeSignature).toEqual({ beats: 3, beatType: 4 });
    expect(vals.measures.every((measure) => measure.beats === 3)).toBe(true);
  });
});

describe('compás de entrada', () => {
  it('se toca con el tramo y se sabe cuánto dura; sin él, no hay entrada', () => {
    const plan = planRun(oda.notes, oda.measures, { from: 4, to: 8, hands: 'both', newFrom: 5 });
    expect(plan).toMatchObject({ offsetBeats: 12, lengthBeats: 20, leadBeats: 4 });
    expect(planRun(oda.notes, oda.measures, { from: 5, to: 8, hands: 'both' }).leadBeats).toBe(0);
  });

  it('al calificar no cuenta: ni por tocarlo mal sube o baja, ni por tocarlo bien', () => {
    const plan = planRun(oda.notes, oda.measures, { from: 4, to: 8, hands: 'both', newFrom: 5 });
    const play = (notes: typeof plan.expected): PlayedNote[] => notes.map((note) => ({ midi: note.midi, t: note.startBeats * 1000 }));
    const options = { bpm: 60, startMs: 0, fromBeat: plan.leadBeats };
    const fresh = plan.expected.filter((note) => note.measure >= 5);
    const known = plan.expected.filter((note) => note.measure === 4);
    // Solo lo nuevo, con teclas de más en la entrada
    const good = gradePerformance(plan.expected, [{ midi: 30, t: 2500 }, { midi: 31, t: 2600 }, ...play(fresh)], options);
    expect(good).toMatchObject({ precision: 1, counts: { onTime: fresh.length, wrong: 0, missed: 0, extra: 0 } });
    // Solo la entrada: lo nuevo quedó sin tocar
    const bad = gradePerformance(plan.expected, play(known), options);
    expect(bad).toMatchObject({ precision: 0, counts: { onTime: 0, missed: fresh.length } });
    // Cada nota de la entrada sí queda marcada, para verla en las notas que caen
    expect(bad.notes.filter((note) => note.measure === 4).every((note) => note.verdict === 'on-time')).toBe(true);
  });
});
