import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExpectedNote } from '../score/timeline';
import { createTakeRecorder, idealTake, playTake, takeLengthMs, takeNoteOff, takeNoteOn, type TakeNote } from './playback';

const timers = { set: (fn: () => void, ms: number) => setTimeout(fn, ms) as unknown as number, clear: (id: number) => clearTimeout(id) };

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('grabar la pasada', () => {
  it('apunta cada nota con su fuerza y lo que duró', () => {
    const recorder = createTakeRecorder();
    takeNoteOn(recorder, 60, 90, 0);
    takeNoteOff(recorder, 60, 480);
    takeNoteOn(recorder, 62, 70, 500);
    takeNoteOff(recorder, 62, 950);
    expect(recorder.notes).toEqual([
      { midi: 60, startMs: 0, durationMs: 480, velocity: 90 },
      { midi: 62, startMs: 500, durationMs: 450, velocity: 70 },
    ]);
  });

  it('una tecla que no se soltó suena un momento, y una que se quedó pegada no dura para siempre', () => {
    const recorder = createTakeRecorder();
    takeNoteOn(recorder, 60, 80, 0);
    takeNoteOn(recorder, 64, 80, 100);
    takeNoteOff(recorder, 64, 60_000);
    expect(recorder.notes[0].durationMs).toBe(400);
    expect(recorder.notes[1].durationMs).toBe(6000);
  });

  it('la misma tecla dos veces son dos notas, y soltar una tecla que no sonaba no hace nada', () => {
    const recorder = createTakeRecorder();
    takeNoteOff(recorder, 60, 10);
    takeNoteOn(recorder, 60, 80, 0);
    takeNoteOff(recorder, 60, 200);
    takeNoteOn(recorder, 60, 80, 300);
    takeNoteOff(recorder, 60, 450);
    expect(recorder.notes.map((note) => [note.startMs, note.durationMs])).toEqual([
      [0, 200],
      [300, 150],
    ]);
  });
});

describe('idealTake', () => {
  it('pone cada nota de la partitura en su momento, al tempo de la pasada', () => {
    const expected = [
      { id: 'a', midi: 60, startBeats: 0, durationBeats: 1, hand: 'right', measure: 1 },
      { id: 'b', midi: 62, startBeats: 1, durationBeats: 2, hand: 'right', measure: 1 },
    ] as ExpectedNote[];
    expect(idealTake(expected, 120)).toEqual([
      { midi: 60, startMs: 0, durationMs: 470, velocity: 76 },
      { midi: 62, startMs: 500, durationMs: 970, velocity: 76 },
    ]);
  });
});

describe('playTake', () => {
  const notes: TakeNote[] = [
    { midi: 60, startMs: 2000, durationMs: 400, velocity: 90 },
    { midi: 64, startMs: 2500, durationMs: 300, velocity: 60 },
  ];

  it('toca cada nota a su tiempo, sin esperar el silencio de antes, y avisa al terminar', () => {
    const play = vi.fn<(midi: number, velocity: number, on: boolean) => void>();
    const onEnd = vi.fn<() => void>();
    playTake(notes, play, onEnd, timers);

    vi.advanceTimersByTime(150);
    expect(play.mock.calls).toEqual([[60, 90, true]]);
    vi.advanceTimersByTime(400);
    expect(play.mock.calls).toEqual([
      [60, 90, true],
      [60, 0, false],
    ]);
    vi.advanceTimersByTime(100);
    expect(play).toHaveBeenLastCalledWith(64, 60, true);
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(play).toHaveBeenLastCalledWith(64, 0, false);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(takeLengthMs(notes)).toBe(950);
  });

  it('detenerla apaga lo que está sonando y ya no toca lo que faltaba', () => {
    const play = vi.fn<(midi: number, velocity: number, on: boolean) => void>();
    const onEnd = vi.fn<() => void>();
    const stop = playTake(notes, play, onEnd, timers);
    vi.advanceTimersByTime(200);
    stop();
    expect(play.mock.calls).toEqual([
      [60, 90, true],
      [60, 0, false],
    ]);
    vi.advanceTimersByTime(5000);
    expect(play).toHaveBeenCalledTimes(2);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('una nota repetida mientras la anterior sigue sonando no se corta con el final de la primera', () => {
    const play = vi.fn<(midi: number, velocity: number, on: boolean) => void>();
    const overlapped: TakeNote[] = [
      { midi: 60, startMs: 0, durationMs: 500, velocity: 80 },
      { midi: 60, startMs: 300, durationMs: 500, velocity: 80 },
    ];
    playTake(overlapped, play, () => undefined, timers);
    vi.advanceTimersByTime(700);
    expect(play.mock.calls.filter(([, , on]) => !on)).toHaveLength(0);
    vi.advanceTimersByTime(300);
    expect(play.mock.calls.filter(([, , on]) => !on)).toHaveLength(1);
  });

  it('sin notas termina enseguida', () => {
    const onEnd = vi.fn<() => void>();
    playTake([], () => undefined, onEnd, timers);
    vi.advanceTimersByTime(60);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(takeLengthMs([])).toBe(0);
  });
});
