// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseScore, type ExpectedNote, type Measure, type ParsedScore } from '../score/timeline';
import { buildAutoLesson, lessonSignature, MAX_SECTION_MEASURES, measuresText, splitSections } from './autoLesson';
import { planRun, SPEEDS } from './session';

const DIR = join(__dirname, '../../public/contenido/partituras');
const read = (file: string) => parseScore(readFileSync(join(DIR, file), 'utf8'));

// Leer las 72 partituras con el DOMParser de jsdom tarda varios segundos: se leen una vez para todas las pruebas
let content: { file: string; score: ParsedScore }[] | null = null;
const allContent = () => (content ??= readdirSync(DIR).filter((file) => file.endsWith('.musicxml')).map((file) => ({ file, score: read(file) })));
const CONTENT_TIMEOUT = 60_000;

/** Partitura inventada: `perMeasure` notas por compás de 4/4 en cada mano de `hands`. */
function fake(measureCount: number, perMeasure: number, hands: ('right' | 'left')[] = ['right']): ParsedScore {
  const measures: Measure[] = Array.from({ length: measureCount }, (_, i) => ({ number: i + 1, startBeats: i * 4, beats: 4 }));
  const notes: ExpectedNote[] = [];
  for (const measure of measures) {
    for (let i = 0; i < perMeasure; i++) {
      for (const hand of hands) {
        notes.push({ id: `${measure.number}-${i}-${hand}`, midi: hand === 'right' ? 64 : 48, startBeats: measure.startBeats + (i * 4) / perMeasure, durationBeats: 4 / perMeasure, hand, measure: measure.number });
      }
    }
  }
  return { notes, measures, timeSignature: { beats: 4, beatType: 4 } };
}

describe('tramos', () => {
  it('parte la pieza en tramos de 4 compases', () => {
    expect(splitSections(read('oda-alegria-facil.musicxml'))).toEqual([
      { from: 1, to: 4 },
      { from: 5, to: 8 },
    ]);
  });

  it('con muchas notas por compás, los tramos son más cortos', () => {
    expect(splitSections(fake(8, 8))).toEqual([
      { from: 1, to: 2 },
      { from: 3, to: 4 },
      { from: 5, to: 6 },
      { from: 7, to: 8 },
    ]);
  });

  it('un compás suelto al final se junta con el tramo anterior', () => {
    expect(splitSections(fake(9, 2))).toEqual([
      { from: 1, to: 4 },
      { from: 5, to: 9 },
    ]);
  });

  it('un tramo sin notas se junta con su vecino', () => {
    const score = fake(12, 2);
    score.notes = score.notes.filter((note) => note.measure <= 4 || note.measure > 8);
    expect(splitSections(score)).toEqual([
      { from: 1, to: 8 },
      { from: 9, to: 12 },
    ]);
  });

  it('con repeticiones, cada compás cuenta una vez', () => {
    const score = read('u10-l04-repeticion.musicxml');
    expect(score.measures).toHaveLength(12);
    expect(splitSections(score)).toEqual([
      { from: 1, to: 4 },
      { from: 5, to: 8 },
    ]);
  });

  it('en las 72 partituras los tramos cubren todos los compases, en orden y sin huecos', { timeout: CONTENT_TIMEOUT }, () => {
    expect(allContent()).toHaveLength(72);
    for (const { file, score } of allContent()) {
      const numbers = [...new Set(score.measures.map((measure) => measure.number))];
      const covered = splitSections(score).flatMap(({ from, to }) => numbers.slice(numbers.indexOf(from), numbers.indexOf(to) + 1));
      expect(covered, file).toEqual(numbers);
    }
  });
});

describe('pasos', () => {
  it('con dos manos: cada mano nota por nota y despacio, luego juntas; al final toda la pieza lenta y a tiempo', () => {
    const steps = buildAutoLesson(fake(8, 2, ['right', 'left'])).steps;
    expect(steps.map((step) => [step.kind, step.from, step.to, step.hands, step.mode, step.speed])).toEqual([
      ['mano', 1, 4, 'right', 'espera', 100],
      ['mano', 1, 4, 'right', 'tiempo', 60],
      ['mano', 1, 4, 'left', 'espera', 100],
      ['mano', 1, 4, 'left', 'tiempo', 60],
      ['tramo', 1, 4, 'both', 'tiempo', 70],
      ['mano', 5, 8, 'right', 'espera', 100],
      ['mano', 5, 8, 'right', 'tiempo', 60],
      ['mano', 5, 8, 'left', 'espera', 100],
      ['mano', 5, 8, 'left', 'tiempo', 60],
      ['tramo', 5, 8, 'both', 'tiempo', 70],
      ['completa', 1, 8, 'both', 'tiempo', 80],
      ['completa', 1, 8, 'both', 'tiempo', 100],
    ]);
    expect(steps[0]).toMatchObject({ label: 'Tramo 1 de 2', title: 'Mano derecha, nota por nota' });
    expect(steps[1]).toMatchObject({ title: 'Mano derecha, despacio' });
    expect(steps[1].detail).toContain('La mano izquierda la toca la app');
  });

  it('con una mano: cada tramo nota por nota, despacio y un poco más rápido', () => {
    const steps = buildAutoLesson(read('oda-alegria-facil.musicxml')).steps;
    expect(steps.map((step) => [step.kind, step.from, step.to, step.mode, step.speed])).toEqual([
      ['tramo', 1, 4, 'espera', 100],
      ['tramo', 1, 4, 'tiempo', 60],
      ['tramo', 1, 4, 'tiempo', 85],
      ['tramo', 5, 8, 'espera', 100],
      ['tramo', 5, 8, 'tiempo', 60],
      ['tramo', 5, 8, 'tiempo', 85],
      ['completa', 1, 8, 'tiempo', 80],
      ['completa', 1, 8, 'tiempo', 100],
    ]);
    expect(steps.every((step) => step.hands === 'both')).toBe(true);
  });

  it('con tres tramos o más, une los tramos de dos en dos', () => {
    const steps = buildAutoLesson(fake(16, 2)).steps;
    const joins = steps.filter((step) => step.kind === 'unir');
    expect(joins.map((step) => [step.from, step.to, step.title])).toEqual([
      [1, 8, 'Tramos 1 y 2 seguidos'],
      [9, 16, 'Tramos 3 y 4 seguidos'],
    ]);
    // Cada unión va justo después de su segundo tramo
    expect(steps.indexOf(joins[0])).toBe(6);
  });

  it('un solo tramo no repite la pieza completa lenta', () => {
    const steps = buildAutoLesson(fake(4, 2, ['right', 'left'])).steps;
    expect(steps.map((step) => step.kind)).toEqual(['mano', 'mano', 'mano', 'mano', 'tramo', 'completa']);
    expect(steps[5].speed).toBe(100);
  });

  it('si en un tramo solo toca una mano, no pide practicar la otra', () => {
    const score = fake(8, 2, ['right', 'left']);
    score.notes = score.notes.filter((note) => note.hand === 'right' || note.measure > 4);
    const first = buildAutoLesson(score).steps.filter((step) => step.from === 1 && step.to === 4);
    expect(first.map((step) => step.hands)).toEqual(['both', 'both', 'both']);
  });

  it('las velocidades existen en el selector y cada paso tiene notas que tocar', { timeout: CONTENT_TIMEOUT }, () => {
    for (const { file, score } of allContent()) {
      for (const step of buildAutoLesson(score).steps) {
        expect(SPEEDS, file).toContain(step.speed);
        expect(planRun(score.notes, score.measures, step).expected.length, `${file} ${step.title}`).toBeGreaterThan(0);
      }
    }
  });

  it('una partitura sin compases no da pasos', () => {
    expect(buildAutoLesson({ notes: [], measures: [], timeSignature: { beats: 4, beatType: 4 } }).steps).toEqual([]);
  });

  it('la huella cambia si cambian los tramos', () => {
    expect(lessonSignature(buildAutoLesson(fake(8, 2)))).toBe(lessonSignature(buildAutoLesson(fake(8, 2))));
    expect(lessonSignature(buildAutoLesson(fake(8, 2)))).not.toBe(lessonSignature(buildAutoLesson(fake(12, 2))));
  });

  it('nombra los compases para leerse en voz alta', () => {
    expect(measuresText(3, 3)).toBe('el compás 3');
    expect(measuresText(1, MAX_SECTION_MEASURES)).toBe('los compases 1 a 4');
  });
});

describe('tramos con repeticiones (planRun)', () => {
  const score = read('u10-l04-repeticion.musicxml');
  const numbers = (from: number, to: number) => planRun(score.notes, score.measures, { from, to, hands: 'both' }).measures.map((measure) => measure.number);

  it('toda la pieza incluye la vuelta de la repetición', () => {
    expect(numbers(1, 8)).toEqual([1, 2, 3, 4, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('el tramo repetido se toca con su vuelta, y el de después solo una vez', () => {
    expect(numbers(1, 4)).toEqual([1, 2, 3, 4, 1, 2, 3, 4]);
    expect(numbers(5, 8)).toEqual([5, 6, 7, 8]);
  });

  it('un tramo que cruza la barra de repetición toma la vez en que suena seguido', () => {
    expect(numbers(3, 6)).toEqual([3, 4, 5, 6]);
    expect(planRun(score.notes, score.measures, { from: 3, to: 6, hands: 'both' }).offsetBeats).toBe(score.measures[6].startBeats);
  });
});
