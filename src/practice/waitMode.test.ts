// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseScore } from '../score/timeline';
import { planRun } from './session';
import { createWaitState, finishWait, waitHelp, waitNoteOn, waitResult, waitTarget } from './waitMode';

describe('modo espera', () => {
  it('de memoria, pedir la nota cuenta como un error, pero no después de terminar', () => {
    const started = waitNoteOn(createWaitState(), [64], [64], 64, 1000).state;
    expect(waitResult(waitHelp(started))).toMatchObject({ correct: 1, errors: 1, precision: 0.5 });
    expect(waitHelp(finishWait(started, 2000)).errors).toBe(0);
  });

  it('avanza con la nota correcta y empieza a contar el tiempo con la primera nota', () => {
    const step = waitNoteOn(createWaitState(), [64], [64], 64, 1000);
    expect(step.advance).toBe(true);
    expect(step.state).toMatchObject({ correct: 1, errors: 0, startedAt: 1000 });
  });

  it('no avanza con una nota equivocada y la cuenta como error', () => {
    const step = waitNoteOn(createWaitState(), [64], [62], 62, 1000);
    expect(step).toMatchObject({ advance: false, wrong: true });
    expect(step.state.errors).toBe(1);
    expect(step.state.lastWrong).toEqual({ midi: 62, t: 1000 });
  });

  it('en un acorde espera a que estén presionadas todas las notas', () => {
    let step = waitNoteOn(createWaitState(), [60, 64, 67], [60], 60, 0);
    expect(step.advance).toBe(false);
    step = waitNoteOn(step.state, [60, 64, 67], [60, 64], 64, 10);
    expect(step.advance).toBe(false);
    step = waitNoteOn(step.state, [60, 64, 67], [60, 64, 67], 67, 20);
    expect(step.advance).toBe(true);
    expect(step.state.correct).toBe(1);
  });

  it('no acepta un acorde si soltaste una nota antes de tocar la última', () => {
    let step = waitNoteOn(createWaitState(), [60, 64], [60], 60, 0);
    step = waitNoteOn(step.state, [60, 64], [64], 64, 500); // el Do ya no está presionado
    expect(step.advance).toBe(false);
  });

  it('calcula precisión, estrellas y tiempo total al terminar', () => {
    let state = createWaitState();
    state = waitNoteOn(state, [60], [62], 62, 1000).state; // error
    for (let i = 0; i < 9; i++) state = waitNoteOn(state, [60], [60], 60, 2000 + i * 500).state;
    state = finishWait(state, 7000);
    expect(waitResult(state)).toEqual({ correct: 9, errors: 1, totalMs: 6000, precision: 0.9, stars: 2, passed: true });
  });

  it('ignora notas después de terminar', () => {
    const state = finishWait(createWaitState(), 0);
    expect(waitNoteOn(state, [60], [61], 61, 10).state.errors).toBe(0);
  });
});

describe('modo espera con tramo y mano (waitTarget)', () => {
  const score = parseScore(readFileSync(join(__dirname, '../../public/contenido/partituras/u04-l04-dos-manos.musicxml'), 'utf8'));
  const plan = (from: number, to: number, hands: 'both' | 'right' | 'left') => planRun(score.notes, score.measures, { from, to, hands });
  const at = (beat: number, hand?: 'right' | 'left') =>
    score.notes.filter((note) => Math.abs(note.startBeats - beat) < 1e-6 && (!hand || note.hand === hand)).map((note) => note.midi).sort((a, b) => a - b);

  it('sin tramo ni mano, pide lo que hay bajo el cursor', () => {
    expect(waitTarget([60, 64], 0, 'both', null)).toEqual({ expected: [60, 64], beforeSpan: false, pastSpan: false, inLead: false });
    expect(waitTarget([60, 64], 0, 'both', plan(1, 4, 'both')).expected).toEqual([60, 64]);
  });

  it('con una mano, solo pide las notas de esa mano en esa posición', () => {
    const beat = score.notes.find((note) => note.hand === 'left')!.startBeats;
    const both = at(beat);
    expect(waitTarget(both, beat, 'left', plan(1, 4, 'left')).expected).toEqual(at(beat, 'left'));
    expect(waitTarget(both, beat, 'right', plan(1, 4, 'right')).expected).toEqual(at(beat, 'right'));
  });

  it('una posición sin notas de la mano elegida queda vacía (se salta sola)', () => {
    // La derecha toca en 0 y 1; la izquierda solo en 0
    const notes = [
      { id: 'a', midi: 64, startBeats: 0, durationBeats: 1, hand: 'right' as const, measure: 1 },
      { id: 'b', midi: 48, startBeats: 0, durationBeats: 2, hand: 'left' as const, measure: 1 },
      { id: 'c', midi: 65, startBeats: 1, durationBeats: 1, hand: 'right' as const, measure: 1 },
    ];
    const left = planRun(notes, [{ number: 1, startBeats: 0, beats: 4 }], { from: 1, to: 1, hands: 'left' });
    expect(waitTarget([48, 64], 0, 'left', left).expected).toEqual([48]);
    expect(waitTarget([65], 1, 'left', left).expected).toEqual([]);
  });

  it('antes del tramo pide llevar el cursor al inicio, y después del tramo termina', () => {
    const span = plan(2, 3, 'both');
    expect(span.offsetBeats).toBeGreaterThan(0);
    expect(waitTarget([60], 0, 'both', span)).toEqual({ expected: [], beforeSpan: true, pastSpan: false, inLead: false });
    expect(waitTarget([60], span.offsetBeats, 'both', span)).toMatchObject({ expected: [60], beforeSpan: false, pastSpan: false });
    expect(waitTarget([60], span.offsetBeats + span.lengthBeats, 'both', span)).toEqual({ expected: [], beforeSpan: false, pastSpan: true, inLead: false });
  });
});

describe('compás de entrada (modo espera)', () => {
  it('avanza y avisa, pero no suma aciertos ni errores', () => {
    const wrong = waitNoteOn(createWaitState(), [64], [62], 62, 1000, false);
    expect(wrong).toMatchObject({ wrong: true, state: { errors: 0, slips: 1, startedAt: 1000 } });
    const right = waitNoteOn(waitHelp(wrong.state, false), [64], [64], 64, 1100, false);
    expect(right).toMatchObject({ advance: true, state: { correct: 0, errors: 0 } });
  });

  it('sabe dónde termina la entrada', () => {
    const score = parseScore(readFileSync(join(__dirname, '../../public/contenido/partituras/oda-alegria-facil.musicxml'), 'utf8'));
    const plan = planRun(score.notes, score.measures, { from: 4, to: 8, hands: 'both', newFrom: 5 });
    expect([12, 15, 16, 20].map((beat) => waitTarget([64], beat, 'both', plan).inLead)).toEqual([true, true, false, false]);
  });
});
