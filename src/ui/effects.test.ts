// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { emitNote } from '../midi/bus';
import { QUIET_MS, isSlow, pauseWhilePlaying } from './effects';

const frames = (ms: number, count = 30) => Array.from({ length: count }, () => ms);

describe('isSlow', () => {
  it('60 cuadros por segundo no es lento', () => expect(isSlow(frames(16.7))).toBe(false));
  it('30 cuadros por segundo, como con el ahorro de batería, sí es lento', () => expect(isSlow(frames(33.3))).toBe(true));
  it('un solo cuadro largo no cuenta', () => expect(isSlow([...frames(16.7), 900])).toBe(false));
  it('con muy pocos cuadros no decide', () => expect(isSlow(frames(200, 3))).toBe(false));
});

describe('pauseWhilePlaying', () => {
  it('detiene el fondo al tocar y lo reanuda un rato después de la última nota', () => {
    vi.useFakeTimers();
    const stop = pauseWhilePlaying();
    const root = document.documentElement;
    const play = () => emitNote({ type: 'on', midi: 60, velocity: 80, t: 0, source: 'midi' });
    play();
    expect(root.hasAttribute('data-tocando')).toBe(true);
    vi.advanceTimersByTime(QUIET_MS - 100);
    play();
    vi.advanceTimersByTime(QUIET_MS - 100);
    expect(root.hasAttribute('data-tocando')).toBe(true);
    vi.advanceTimersByTime(200);
    expect(root.hasAttribute('data-tocando')).toBe(false);
    play();
    stop();
    expect(root.hasAttribute('data-tocando')).toBe(false);
    vi.useRealTimers();
  });
});
