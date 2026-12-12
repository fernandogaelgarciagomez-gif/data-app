// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { handsIn, SPEEDS } from '../practice/session';
import type { ScoreEntry } from '../score/library';
import { parseScore } from '../score/timeline';
import { EXPO_ACTIVITIES, EXPO_LEVELS, expoInstructions } from './activities';
import { addExpoEntry, clearExpoLog, expoCsv, nextVisitor, readExpoLog, summarizeExpo } from './log';

const folder = 'public/contenido/partituras/';
const index = JSON.parse(readFileSync(`${folder}indice.json`, 'utf-8')) as ScoreEntry[];

describe('actividades de la exposición', () => {
  it('son tres niveles con tres actividades cada uno, numeradas 1, 2 y 3', () => {
    for (const { id } of EXPO_LEVELS) expect(EXPO_ACTIVITIES.filter((item) => item.level === id).map((item) => item.number)).toEqual([1, 2, 3]);
  });

  it.each(EXPO_ACTIVITIES.map((item) => [item.title, item] as const))('%s: existe, dice bien cuántas manos usa y dura menos de un minuto a su tempo', (_, activity) => {
    const entry = index.find((item) => item.id === activity.scoreId)!;
    const score = parseScore(readFileSync(folder + entry.archivo, 'utf-8'));
    expect(handsIn(score.notes).size).toBe(activity.hands);
    const numbers = score.measures.map((measure) => measure.number);
    const span = activity.span ?? { from: numbers[0], to: numbers[numbers.length - 1] };
    expect(numbers).toEqual(expect.arrayContaining([span.from, span.to]));
    expect(SPEEDS).toContain(activity.speed ?? 100);
    const beats = Math.max(...score.notes.map((note) => note.startBeats + note.durationBeats));
    expect((beats * 60) / ((entry.tempo * (activity.speed ?? 100)) / 100)).toBeLessThan(60);
  });

  it('las instrucciones dicen el pulso real', () => {
    const activity = EXPO_ACTIVITIES.find((item) => item.id === 'd1')!;
    expect(expoInstructions(activity, { tempo: 80 })).toContain('a 56 por minuto');
  });
});

describe('registro del puesto', () => {
  beforeEach(() => localStorage.clear());

  it('cuenta personas y actividades por nivel, sin nombres', () => {
    addExpoEntry({ fecha: 1, visitante: 1, actividad: 'p1', precision: 1 });
    addExpoEntry({ fecha: 2, visitante: 1, actividad: 'p2', precision: 0.5 });
    const log = addExpoEntry({ fecha: 3, visitante: 2, actividad: 'd1', precision: 0.6 });
    const summary = summarizeExpo(log);
    expect([summary.visitors, summary.plays]).toEqual([2, 3]);
    expect(summary.levels.map(({ plays, precision }) => [plays, precision])).toEqual([[2, 0.75], [0, null], [1, 0.6]]);
    expect(nextVisitor(readExpoLog())).toBe(3);
  });

  it('un título con coma no parte la columna en Excel', () => {
    const csv = expoCsv(addExpoEntry({ fecha: new Date(2026, 11, 14, 9, 5).getTime(), visitante: 1, actividad: 'p1', precision: 0.917 }));
    expect(csv.split('\r\n')[1]).toBe('2026-12-14,09:05,1,Principiante,"Cinco notas, de Do a Sol",92');
  });

  it('un registro dañado se toma como vacío, y borrar lo deja en cero', () => {
    localStorage.setItem('data.exposicion', '{roto');
    expect(readExpoLog()).toEqual([]);
    addExpoEntry({ fecha: 1, visitante: 1, actividad: 'p1', precision: 1 });
    clearExpoLog();
    expect(readExpoLog()).toEqual([]);
  });
});
