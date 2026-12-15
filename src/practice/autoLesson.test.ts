// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseScore, type ExpectedNote, type Measure, type ParsedScore } from '../score/timeline';
import { type AutoStep } from './autoLesson';
import { buildAutoLesson as build, carryIndex, carryResults, climb, entryFor, lessonSignature, levelSizes, locateStep, speedLadder, MAX_SECTION_MEASURES, measuresText, splitSections } from './autoLesson';
import { planRun } from './session';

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

const TEMPO = 60;
const buildAutoLesson = (score: ParsedScore, tempo = TEMPO) => build(score, tempo);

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
  const short = (step: AutoStep) => [step.kind, step.from, step.to, step.hands, step.memory ? `${step.mode} sin ver` : step.mode, step.ladder.join(' ')];

  it('con dos manos: cada mano, juntas, de memoria y conectando; al final toda la canción', () => {
    const steps = buildAutoLesson(fake(8, 2, ['right', 'left'])).steps;
    const part = (from: number, to: number) => [
      ['mano', from, to, 'right', 'espera', ''],
      ['mano', from, to, 'right', 'tiempo', '40'],
      ['mano', from, to, 'left', 'espera', ''],
      ['mano', from, to, 'left', 'tiempo', '40'],
      ['tramo', from, to, 'both', 'espera', ''],
      ['tramo', from, to, 'both', 'tiempo', '40 50 60'],
      ['memoria', from, to, 'both', 'espera sin ver', ''],
    ];
    expect(steps.map(short)).toEqual([
      ...part(1, 4),
      ...part(5, 8),
      ['completa', 1, 8, 'both', 'tiempo', '48'],
      ['completa', 1, 8, 'both', 'tiempo', '60'],
      ['memoria', 1, 8, 'both', 'espera sin ver', ''],
      ['memoria', 1, 8, 'both', 'tiempo sin ver', '48 60'],
    ]);
    expect(steps[0]).toMatchObject({ label: 'Nivel 1 · Parte 1', title: 'Mano derecha, nota por nota' });
    expect(steps[1].detail).toContain('La mano izquierda la toca la app');
  });

  it('un solo tramo no repite la canción lenta ni de memoria', () => {
    const steps = buildAutoLesson(fake(4, 2, ['right', 'left'])).steps;
    expect(steps.map((step) => step.kind)).toEqual(['mano', 'mano', 'mano', 'mano', 'tramo', 'tramo', 'memoria', 'completa', 'memoria']);
    expect(steps[7].ladder).toEqual([TEMPO]);
  });

  it('los niveles se reparten parejo, de dos a cinco partes', () => {
    expect([1, 2, 3, 4, 7, 14, 27].map(levelSizes)).toEqual([[1], [2], [3], [2, 2], [3, 2, 2], [4, 4, 3, 3], [5, 5, 5, 4, 4, 4].slice(0, 6)]);
    for (let parts = 1; parts <= 120; parts++) {
      const sizes = levelSizes(parts);
      expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(parts);
      expect(Math.min(...sizes), `${parts}`).toBeGreaterThanOrEqual(Math.min(parts, 2));
      expect(Math.max(...sizes)).toBeLessThanOrEqual(5);
    }
    expect(levelSizes(0)).toEqual([]);
  });

  it('cada parte se conecta con lo anterior del nivel, y cada cierre con la canción desde el principio', () => {
    // 56 compases: 14 partes en 4 niveles de 4, 4, 3 y 3
    const lesson = buildAutoLesson(fake(56, 2));
    expect(lesson.levels.map((level) => [level.title, level.from, level.to])).toEqual([
      ['Nivel 1', 1, 16],
      ['Nivel 2', 17, 32],
      ['Nivel 3', 33, 44],
      ['Nivel 4', 45, 56],
      ['Toda la canción', 1, 56],
    ]);
    const joins = (level: number) =>
      lesson.levels[level].blocks.map((block) => [block.title, ...block.steps.map((step) => lesson.steps[step]).filter((step) => step.kind === 'unir').map((step) => `${step.from}-${step.to}`)]);
    expect(joins(0)).toEqual([['Parte 1'], ['Parte 2', '1-8'], ['Parte 3', '1-12'], ['Parte 4', '1-16'], ['Cierre del nivel']]);
    expect(joins(1)).toEqual([['Parte 1', '13-20'], ['Parte 2', '17-24'], ['Parte 3', '17-28'], ['Parte 4', '17-32'], ['Cierre del nivel', '1-32']]);
    // El cierre del último nivel sería toda la canción, que ya tiene el suyo
    expect(joins(3).at(-1)).toEqual(['Cierre del nivel']);
    const closing = lesson.levels[1].blocks.at(-1)!;
    expect(closing.steps.map((step) => lesson.steps[step].title)).toEqual(['Nivel 2 de memoria', 'La canción hasta aquí']);
  });

  it('todos los pasos están en un solo bloque, en orden', { timeout: CONTENT_TIMEOUT }, () => {
    for (const { file, score } of allContent()) {
      const lesson = buildAutoLesson(score);
      const listed = lesson.levels.flatMap((level) => level.blocks.flatMap((block) => block.steps));
      expect(listed, file).toEqual(lesson.steps.map((_, i) => i));
      listed.forEach((index) => {
        const { level, block } = locateStep(lesson, index);
        expect(lesson.levels[level].blocks[block].steps).toContain(index);
      });
    }
  });

  it('los cambios de posición van antes del metrónomo de esa mano', () => {
    const score = fake(4, 2, ['right', 'left']);
    for (const note of score.notes) if (note.hand === 'left' && note.measure >= 3) note.midi = 60;
    const titles = buildAutoLesson(score).steps.map((step) => step.title);
    expect(titles.slice(2, 5)).toEqual(['Mano izquierda, nota por nota', 'Mano izquierda, cambios de posición', 'Mano izquierda, despacio']);
    expect(buildAutoLesson(score).steps[3].detail).toContain('La mano izquierda sube una octava.');
  });

  it('si en un tramo solo toca una mano, no pide practicar la otra', () => {
    const score = fake(8, 2, ['right', 'left']);
    score.notes = score.notes.filter((note) => note.hand === 'right' || note.measure > 4);
    const first = buildAutoLesson(score).steps.filter((step) => step.from === 1 && step.to === 4);
    expect(first.map((step) => step.hands)).toEqual(['both', 'both', 'both']);
  });

  it('cada paso tiene notas que tocar y, con metrónomo, al menos una velocidad', { timeout: CONTENT_TIMEOUT }, () => {
    for (const { file, score } of allContent()) {
      for (const step of buildAutoLesson(score).steps) {
        expect(step.ladder.length > 0, file).toBe(step.mode === 'tiempo');
        expect((step.moves ?? []).length > 0, file).toBe(step.mode === 'cambio');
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

describe('escalera de velocidades', () => {
  it('depende del tempo de la pieza y siempre termina en él', () => {
    expect(speedLadder(60)).toEqual([40, 50, 60]);
    expect(speedLadder(80)).toEqual([40, 50, 60, 70, 80]);
    expect(speedLadder(120)).toEqual([50, 70, 85, 105, 120]);
  });

  it('una mano sola sube solo hasta el 70 %', () => {
    expect(speedLadder(60, true)).toEqual([40]);
    expect(speedLadder(80, true)).toEqual([40, 55]);
    expect(speedLadder(120, true)).toEqual([50, 70, 85]);
  });

  it('con cualquier tempo sube siempre, sin repetir velocidades y con cinco como máximo', () => {
    for (let tempo = 20; tempo <= 240; tempo++) {
      for (const hand of [false, true]) {
        const ladder = speedLadder(tempo, hand);
        expect(ladder.length, `${tempo}`).toBeLessThanOrEqual(hand ? 3 : 5);
        expect(ladder, `${tempo}`).toEqual([...new Set(ladder)].sort((a, b) => a - b));
        expect(ladder[ladder.length - 1], `${tempo}`).toBeLessThanOrEqual(tempo);
      }
      expect(speedLadder(tempo).at(-1)).toBe(tempo);
    }
  });

  it('sube al lograr, se queda al primer fallo, baja al segundo y termina con la última', () => {
    expect(climb({ rung: 0, fails: 1 }, 3, true)).toEqual({ move: 'up', state: { rung: 1, fails: 0 } });
    expect(climb({ rung: 1, fails: 0 }, 3, false)).toEqual({ move: 'again', state: { rung: 1, fails: 1 } });
    expect(climb({ rung: 1, fails: 1 }, 3, false)).toEqual({ move: 'down', state: { rung: 0, fails: 0 } });
    expect(climb({ rung: 0, fails: 1 }, 3, false).move).toBe('again');
    expect(climb({ rung: 2, fails: 0 }, 3, true).move).toBe('done');
  });
});

describe('avance guardado antes de la escalera', () => {
  // La huella de antes: 5 pasos por tramo a dos manos, con la velocidad en % del tempo
  const OLD = '1-4-right-espera-100|1-4-right-tiempo-60|1-4-left-espera-100|1-4-left-tiempo-60|1-4-both-tiempo-70|1-4-both-tiempo-100';
  const lesson = build(fake(4, 2, ['right', 'left']), 80);

  it('conserva las manos por separado y la pieza a tiempo; lo nuevo queda por hacer', () => {
    const results = { 0: 'a', 1: 'b', 2: 'c', 3: 'd', 4: 'e', 5: 'f' };
    expect(carryResults(lesson, 80, OLD, results)).toEqual({ 0: 'a', 1: 'b', 2: 'c', 3: 'd', 7: 'f' });
  });

  it('retoma en el mismo paso o, si ya no existe, en los mismos compases', () => {
    const long = build(fake(16, 2, ['right', 'left']), 80);
    const old = '1-4-right-espera-100|9-12-left-tiempo-40/55|9-12-otra-100|9-16-both-tiempo-64';
    expect(long.steps[carryIndex(long, old, 1)!]).toMatchObject({ from: 9, to: 12, title: 'Mano izquierda, despacio' });
    expect(long.steps[carryIndex(long, '9-12-both-nada-100', 0)!]).toMatchObject({ from: 9, to: 12, title: 'Mano derecha, nota por nota' });
    expect(carryIndex(long, old, 2)).toBeNull();
    expect(carryIndex(long, old, 9)).toBeNull();
  });

  it('la memoria se conserva y no se da por hecha con el mismo tramo visto', () => {
    const signature = lessonSignature(lesson);
    const memory = lesson.steps.findIndex((step) => step.kind === 'memoria');
    expect(carryResults(lesson, 80, signature, { [memory]: 'm' })).toEqual({ [memory]: 'm' });
    expect(carryResults(lesson, 80, signature, { 4: 'visto' })).toEqual({ 4: 'visto' });
  });

  it('no inventa pasos superados, y una huella irreconocible no rompe nada', () => {
    expect(carryResults(lesson, 80, OLD, { 1: 'b' })).toEqual({ 1: 'b' });
    expect(carryResults(lesson, 80, 'otra cosa', { 0: 'a' })).toEqual({});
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

describe('compás de entrada', () => {
  const entries = (score: ParsedScore) => buildAutoLesson(score).steps.map((step) => ({ kind: step.kind, from: step.from, hands: step.hands, entry: step.entry }));

  it('cada parte empieza en el último compás de la anterior, también al cambiar de nivel; la primera no', () => {
    const steps = entries(fake(24, 4, ['right', 'left'])).filter((step) => ['mano', 'tramo'].includes(step.kind));
    expect(steps.length).toBeGreaterThan(0);
    for (const step of steps) expect(step.entry).toBe(step.from === 1 ? undefined : step.from - 1);
  });

  it('de memoria también, pero no al unir, en los cierres ni en toda la canción', () => {
    const { levels, steps } = buildAutoLesson(fake(24, 4));
    for (const level of levels) for (const block of level.blocks) for (const i of block.steps) {
      const inPart = block.title.startsWith('Parte') && ['tramo', 'memoria'].includes(steps[i].kind);
      expect(steps[i].entry).toBe(inPart && steps[i].from > 1 ? steps[i].from - 1 : undefined);
    }
  });

  it('si esa mano no toca nada en el compás anterior, empieza en lo nuevo', () => {
    const score = fake(8, 4, ['right', 'left']);
    score.notes = score.notes.filter((note) => note.measure !== 4 || note.hand === 'right');
    const second = entries(score).filter((step) => step.from === 5);
    expect(second.find((step) => step.hands === 'right')?.entry).toBe(4);
    expect(second.find((step) => step.hands === 'left')?.entry).toBeUndefined();
    expect(second.find((step) => step.kind === 'tramo')?.entry).toBe(4);
  });

  it('solo se usa si ya se aprendió con las dos manos', () => {
    const lesson = buildAutoLesson(fake(8, 4, ['right', 'left']));
    const index = lesson.steps.findIndex((step) => step.entry === 4);
    const oneHand = lesson.steps.findIndex((step) => step.from === 1 && step.hands === 'right');
    const both = lesson.steps.findIndex((step) => step.from === 1 && step.kind === 'tramo');
    expect(entryFor(lesson, index, () => false)).toBeUndefined();
    expect(entryFor(lesson, index, (i) => i === oneHand)).toBeUndefined();
    expect(entryFor(lesson, index, (i) => i === both)).toBe(4);
    expect(entryFor(lesson, both, () => true)).toBeUndefined();
  });

  it('no cambia la huella: el avance guardado se queda igual', () => {
    expect(lessonSignature(buildAutoLesson(fake(8, 4)))).toContain('5-8-both-espera-100');
  });

  it('en las 72 partituras, la entrada es el compás que suena justo antes y siempre tiene notas que tocar', () => {
    for (const { file, score } of allContent()) {
      for (const step of buildAutoLesson(score).steps) {
        if (step.entry === undefined) continue;
        const plan = planRun(score.notes, score.measures, { from: step.entry, to: step.to, hands: step.hands, newFrom: step.from });
        const alone = planRun(score.notes, score.measures, { from: step.from, to: step.to, hands: step.hands });
        expect(plan.measures.slice(1), file).toEqual(alone.measures);
        expect(plan.expected.filter((note) => note.startBeats < plan.leadBeats - 1e-6).length, file).toBeGreaterThan(0);
      }
    }
  }, CONTENT_TIMEOUT);
});
