// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseScore } from '../score/timeline';
import { changedPassage, copyMeasure, findDoubts, sameMeasures } from './assist';
import { setDuration, setPitch, transpose } from './edit';
import { scoreInfo } from './explain';
import { modelFromParsed, type ScoreModel } from './model';

const bar = (measure: number, midis: number[]) => midis.map((midi, i) => ({ start: (measure - 1) * 4 + i, duration: 1, midis: [midi] }));
const song = (...bars: number[][]): ScoreModel => ({ title: 'Prueba', composer: '', tempo: 80, beats: 4, beatType: 4, fifths: 0, right: bars.flatMap((midis, i) => bar(i + 1, midis)), left: [] });
const A = [60, 62, 64, 65];
const B = [67, 65, 64, 62];

describe('pasajes que se repiten', () => {
  it('sabe qué compás cambió y dónde más estaba igual', () => {
    const before = song(A, B, A, A);
    const after = setPitch(before, { hand: 'right', index: 1, midi: 62 }, 59).model;
    const passage = changedPassage(before, after)!;
    expect(passage).toEqual({ hand: 'right', measure: 1 });
    expect(sameMeasures(before, passage)).toEqual([3, 4]);
    const copied = copyMeasure(after, passage, [3, 4]);
    expect(copied.right.map((event) => event.midis[0])).toEqual([60, 59, 64, 65, ...B, 60, 59, 64, 65, 60, 59, 64, 65]);
    expect(copied.right.map((event) => event.start)).toEqual(before.right.map((event) => event.start));
  });

  it('un cambio de duración cuenta; sin cambios o en varios compases, no propone nada', () => {
    const before = song(A, A);
    expect(changedPassage(before, setDuration(before, { hand: 'right', index: 0 }, 0.5))).toEqual({ hand: 'right', measure: 1 });
    expect(changedPassage(before, { ...before, title: 'Otro' })).toBeNull();
    expect(changedPassage(before, copyMeasure(song(B, A), { hand: 'right', measure: 1 }, [2]))).toBeNull();
  });

  it('dos compases con pocas notas no son un pasaje', () => {
    expect(sameMeasures({ ...song(), right: [bar(1, [60])[0], bar(2, [60])[0]] }, { hand: 'right', measure: 1 })).toEqual([]);
  });
});

describe('notas dudosas', () => {
  it('una nota distinta en un pasaje que se repite: propone la de los demás', () => {
    const [doubt, ...rest] = findDoubts(song(A, B, A, [60, 62, 63, 65]));
    expect(rest).toEqual([]);
    expect(doubt).toMatchObject({ kind: 'distinta', measure: 4, note: { start: 14, midi: 63 }, suggested: 64, fix: { action: 'cambiar' } });
    expect(findDoubts(doubt.fix!.model)).toEqual([]);
  });

  it('una nota que falta o que sobra en ese pasaje', () => {
    const missing = song(A, A, A);
    missing.right.splice(9, 1);
    expect(findDoubts(missing)[0]).toMatchObject({ measure: 3, note: null, suggested: 62, fix: { action: 'agregar', model: song(A, A, A) } });
    const extra = song(A, A, A);
    extra.right[8] = { ...extra.right[8], midis: [60, 72] };
    expect(findDoubts(extra)[0]).toMatchObject({ note: { start: 8, midi: 72 }, fix: { action: 'borrar', model: song(A, A, A) } });
  });

  it('una alteración suelta fuera de la tonalidad, pero no un paso cromático', () => {
    const base = [A, B, [64, 65, 67, 69], [71, 69, 67, 65], [64, 62, 60, 62], [64, 67, 72, 71]];
    expect(findDoubts(song(...base))).toEqual([]);
    const wrong = song(...base, [60, 63, 67, 64]);
    expect(findDoubts(wrong)[0]).toMatchObject({ kind: 'tonalidad', note: { start: 25, midi: 63 }, suggested: 64 });
    expect(findDoubts(song(...base, [62, 63, 64, 65]))).toEqual([]);
  });

  it('una nota demasiado corta que no completa el tiempo', () => {
    const model = song(A, B, [64, 65, 67, 69]);
    model.right[5] = { ...model.right[5], duration: 0.25 };
    expect(findDoubts(model)[0]).toMatchObject({ kind: 'corta', measure: 2, fix: { action: 'alargar', model: song(A, B, [64, 65, 67, 69]) } });
  });

  it('en las partituras del contenido, que están bien escritas, casi no duda', () => {
    const dir = 'public/contenido/partituras/';
    const found = readdirSync(dir)
      .filter((file) => file.endsWith('.musicxml'))
      .flatMap((file) => {
        const xml = readFileSync(dir + file, 'utf8');
        const model = modelFromParsed(parseScore(xml), { title: file, composer: '', tempo: 80, fifths: scoreInfo(xml).fifths });
        return findDoubts(model).map((doubt) => `${file} c${doubt.measure} ${doubt.kind} ${doubt.fix?.action} ${doubt.note?.midi}→${doubt.suggested}`);
      });
    expect(found.length, found.join('\n')).toBeLessThanOrEqual(5);
  });
});

it('subir y bajar regresa a la misma nota', () => {
  const model = song(A);
  const up = transpose(model, { hand: 'right', index: 0, midi: 60 }, 1);
  expect(transpose(up.model, up.selection, -1).model).toEqual(model);
});
