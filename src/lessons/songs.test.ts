// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { planRun } from '../practice/session';
import { parseScore } from '../score/timeline';
import type { Lesson, Step } from './content';

const DIR = 'public/contenido';
type PieceStep = Extract<Step, { tipo: 'ejercicio' | 'cancion' }>;

const songs = readdirSync(`${DIR}/lecciones`)
  .map((file) => JSON.parse(readFileSync(`${DIR}/lecciones/${file}`, 'utf-8')) as Lesson)
  .flatMap(({ id, pasos }) => {
    const song = pasos.find((step): step is PieceStep => step.tipo === 'cancion');
    if (!song) return [];
    return [{ id, song, steps: pasos.filter((step): step is PieceStep => 'partitura' in step && step.partitura === song.partitura) }];
  });

describe('canciones de las lecciones', () => {
  it('son 10, 6 a dos manos', () => {
    expect(songs).toHaveLength(10);
    expect(songs.filter(({ song }) => song.manos === 'ambas')).toHaveLength(6);
  });

  it.each(songs)('$id: de menos a más, y solo se saltan los pasos de apoyo', ({ song, steps }) => {
    const shape = steps.map((step) => `${step.tipo} ${step.modo} ${step.manos}${step.opcional ? ' opcional' : ''}`);
    const hands = song.manos === 'ambas' ? ['ejercicio espera der opcional', 'ejercicio espera izq opcional'] : [];
    expect(shape).toEqual([...hands, `ejercicio espera ${song.manos}`, `ejercicio tiempo ${song.manos} opcional`, `cancion tiempo ${song.manos}`]);
    // La velocidad intermedia, alrededor de tres cuartos de la final
    const ratio = steps.at(-2)!.tempo / song.tempo;
    expect(ratio).toBeGreaterThanOrEqual(0.7);
    expect(ratio).toBeLessThanOrEqual(0.8);
  });

  it.each(songs.filter(({ song }) => song.manos === 'ambas'))('$id: cada mano tiene qué tocar, y juntas son la pieza', ({ song }) => {
    const { notes, measures } = parseScore(readFileSync(`${DIR}/partituras/${song.partitura}`, 'utf-8'));
    const span = { from: measures[0].number, to: measures.at(-1)!.number };
    const count = (hands: 'right' | 'left' | 'both') => planRun(notes, measures, { ...span, hands }).expected.length;
    expect(count('right')).toBeGreaterThan(4);
    expect(count('left')).toBeGreaterThan(4);
    expect(count('right') + count('left')).toBe(count('both'));
  });
});
