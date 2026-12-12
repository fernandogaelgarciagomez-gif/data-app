// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { melodyOnly } from '../practice/accompanist';
import { handsIn, planRun, SPEEDS } from '../practice/session';
import type { ScoreEntry } from '../score/library';
import { parseScore } from '../score/timeline';
import { EXPO_ACTIVITIES, EXPO_LEVELS, EXPO_SONGS, expoInstructions } from './activities';
import { EXPO_LESSONS } from './lessons';
import { addExpoEntry, clearExpoLog, expoCsv, nextVisitor, readExpoLog, summarizeExpo } from './log';
import { defaultSpan, readOwnSongs, spanInfo, writeOwnSongs } from './ownSongs';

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

describe('fragmentos conocidos', () => {
  it.each(EXPO_SONGS.map((song) => [song.titulo, song] as const))('%s: una nota a la vez, con acompañamiento, en un teclado de 61 teclas y en menos de medio minuto', (_, song) => {
    const score = parseScore(song.xml!);
    const plan = planRun(score.notes, score.measures, { ...defaultSpan(score), to: score.measures.length, hands: 'right' });
    expect(new Set(plan.expected.map((note) => note.startBeats)).size).toBe(plan.expected.length);
    expect(plan.accompaniment.length).toBeGreaterThan(10);
    for (const note of score.notes) expect(note.midi >= 36 && note.midi <= 96).toBe(true);
    expect((plan.lengthBeats * 60) / song.tempo).toBeLessThan(30);
  });
});

describe('minilecciones', () => {
  const texts = EXPO_LESSONS.flatMap((lesson) => lesson.steps.flatMap((step) => (step.tipo === 'explicacion' ? [step.texto] : step.tipo === 'pruebalo' ? [step.instruccion, step.pista ?? ''] : [])));

  it('cada una explica una vez y luego se toca', () => {
    for (const { steps } of EXPO_LESSONS) expect(steps.map((step) => step.tipo === 'explicacion')).toEqual([true, ...steps.slice(1).map(() => false)]);
  });

  it('siguen la guía de redacción: frases cortas, sin paréntesis ni "fácil"', () => {
    for (const text of texts) {
      expect(text).not.toMatch(/[()]|\b(f[aá]cil|simple|sencill[oa])\b/i);
      for (const phrase of text.split(/(?<=[.!?…:])\s+/)) expect(phrase.split(/\s+/).length).toBeLessThan(15);
    }
  });
});

describe('canciones propias', () => {
  beforeEach(() => localStorage.clear());

  it('propone los primeros ocho compases y cuenta solo las notas de la melodía', () => {
    const score = parseScore(EXPO_SONGS[1].xml!);
    const span = defaultSpan(score);
    expect(span).toEqual({ from: 1, to: 8 });
    const melody = melodyOnly(score).notes.filter((note) => note.hand === 'right').length;
    expect(spanInfo(score, span, 112)).toEqual({ notes: melody, seconds: 17 });
  });

  it('guarda cuáles y qué compases; algo dañado se toma como ninguna', () => {
    writeOwnSongs([{ id: 3, from: 5, to: 9 }]);
    expect(readOwnSongs()).toEqual([{ id: 3, from: 5, to: 9 }]);
    localStorage.setItem('data.exposicion.canciones', '{roto');
    expect(readOwnSongs()).toEqual([]);
  });

  it('en el registro no sale el título de una canción propia', () => {
    const csv = expoCsv(addExpoEntry({ fecha: 1, visitante: 1, actividad: 'mia-3', precision: 1 }));
    expect(csv).toContain('Canciones,"Canción propia",100');
    expect(summarizeExpo(readExpoLog()).levels[1].plays).toBe(1);
  });
});

describe('registro del puesto', () => {
  beforeEach(() => localStorage.clear());

  it('una minilección cuenta, pero sin calificación', () => {
    const log = addExpoEntry({ fecha: 1, visitante: 1, actividad: 'l1', precision: null });
    expect(readExpoLog()).toEqual(log);
    expect(summarizeExpo(log).levels[0]).toEqual({ id: 'aprende', title: 'Minilecciones', plays: 1, precision: null });
    expect(expoCsv(log)).toContain('Minilecciones,"Encuentra el Do",');
  });

  it('cuenta personas y actividades por nivel, sin nombres', () => {
    addExpoEntry({ fecha: 1, visitante: 1, actividad: 'p1', precision: 1 });
    addExpoEntry({ fecha: 2, visitante: 1, actividad: 'p2', precision: 0.5 });
    const log = addExpoEntry({ fecha: 3, visitante: 2, actividad: 'd1', precision: 0.6 });
    const summary = summarizeExpo(log);
    expect([summary.visitors, summary.plays]).toEqual([2, 3]);
    expect(summary.levels.map(({ plays, precision }) => [plays, precision])).toEqual([[0, null], [0, null], [2, 0.75], [0, null], [1, 0.6]]);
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
