import { describe, expect, it } from 'vitest';
import { createWaitState, finishWait, waitNoteOn, waitResult } from './waitMode';

describe('modo espera', () => {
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
