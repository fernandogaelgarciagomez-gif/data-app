import { describe, expect, it } from 'vitest';
import { RHYTHM_BEATS, gradeRhythm, makeRhythm, rhythmOnsets, rhythmStaffNotes, type RhythmCell, type RhythmLevel } from './rhythm';

/** Números al azar repetibles, para que la prueba no dependa de la suerte. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const q: RhythmCell = { figure: 'q', beats: 1, rest: false };
const h: RhythmCell = { figure: 'h', beats: 2, rest: false };
const eighth: RhythmCell = { figure: '8', beats: 0.5, rest: false };
const rest: RhythmCell = { figure: 'q', beats: 1, rest: true };

describe('makeRhythm', () => {
  it('cada compás suma cuatro tiempos, en los tres niveles', () => {
    for (const level of [1, 2, 3] as RhythmLevel[]) {
      for (let seed = 1; seed <= 40; seed++) {
        for (const bar of makeRhythm(level, 2, seeded(seed))) {
          expect(bar.reduce((sum, cell) => sum + cell.beats, 0)).toBe(RHYTHM_BEATS);
        }
      }
    }
  });

  it('el nivel 1 no trae corcheas ni silencios, y el 2 no trae silencios', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const easy = makeRhythm(1, 2, seeded(seed)).flat();
      expect(easy.some((cell) => cell.figure === '8' || cell.rest)).toBe(false);
      expect(makeRhythm(2, 2, seeded(seed)).flat().some((cell) => cell.rest)).toBe(false);
    }
  });

  it('las corcheas van de dos en dos y empiezan en el tiempo', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const bar of makeRhythm(3, 2, seeded(seed))) {
        let beat = 0;
        // Las corcheas que caen en el tiempo, y la figura que le sigue a cada una
        const afterEighth: (string | undefined)[] = [];
        bar.forEach((cell, i) => {
          if (cell.figure === '8' && Number.isInteger(beat)) afterEighth.push(bar[i + 1]?.figure);
          beat += cell.beats;
        });
        expect(afterEighth.every((figure) => figure === '8')).toBe(true);
      }
    }
  });

  it('ningún compás empieza con silencio y dos compases seguidos casi nunca son iguales', () => {
    let repeated = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const [first, second] = makeRhythm(3, 2, seeded(seed));
      expect(first[0].rest).toBe(false);
      expect(second[0].rest).toBe(false);
      if (first.length === second.length && first.every((cell, i) => cell === second[i])) repeated++;
    }
    expect(repeated).toBeLessThanOrEqual(1);
  });

  it('con una suerte que siempre da lo mismo, termina', () => {
    expect(makeRhythm(1, 2, () => 0)).toHaveLength(2);
  });
});

describe('rhythmOnsets y rhythmStaffNotes', () => {
  const rhythm = [
    [q, eighth, eighth, h],
    [h, rest, q],
  ];

  it('dice en qué tiempo cae cada golpe, sin los silencios', () => {
    expect(rhythmOnsets(rhythm)).toEqual([0, 1, 1.5, 2, 4, 7]);
  });

  it('escribe cada compás para el pentagrama', () => {
    expect(rhythmStaffNotes(rhythm[0])).toEqual(['B4/q', 'B4/8', 'B4/8', 'B4/h']);
    expect(rhythmStaffNotes(rhythm[1])).toEqual(['B4/h', 'r/q', 'B4/q']);
  });
});

describe('gradeRhythm', () => {
  const windows = { onTime: 100, late: 250 };
  const expected = [0, 1000, 2000, 3000];

  it('todos los golpes a tiempo dan 100 %', () => {
    const grade = gradeRhythm(expected, [10, 990, 2040, 3000], windows);
    expect(grade.hits.map((hit) => hit.verdict)).toEqual(['on-time', 'on-time', 'on-time', 'on-time']);
    expect(grade).toMatchObject({ extra: 0, precision: 1 });
  });

  it('distingue adelantado, atrasado y omitido', () => {
    const grade = gradeRhythm(expected, [-180, 1200, 3000], windows);
    expect(grade.hits.map((hit) => hit.verdict)).toEqual(['early', 'late', 'missed', 'on-time']);
    expect(grade.hits[0].deltaMs).toBe(-180);
    expect(grade.hits[2].deltaMs).toBeUndefined();
    expect(grade.precision).toBeCloseTo((0.5 + 0.5 + 0 + 1) / 4);
  });

  it('un golpe en un silencio o de más baja la precisión', () => {
    const grade = gradeRhythm(expected, [0, 1000, 1500, 2000, 3000], windows);
    expect(grade.extra).toBe(1);
    expect(grade.precision).toBeCloseTo(4 / 5);
  });

  it('un golpe no vale para dos notas, ni en corcheas rápidas', () => {
    const fast = [0, 250, 500, 750];
    const grade = gradeRhythm(fast, [120], windows);
    expect(grade.hits.filter((hit) => hit.verdict !== 'missed')).toHaveLength(1);
    expect(gradeRhythm(fast, [0, 250, 500, 750], windows).precision).toBe(1);
  });

  it('sin tocar nada, todo queda omitido', () => {
    const grade = gradeRhythm(expected, [], windows);
    expect(grade.hits.every((hit) => hit.verdict === 'missed')).toBe(true);
    expect(grade.precision).toBe(0);
  });
});
