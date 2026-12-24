// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emitNote } from '../midi/bus';
import { IDLE_MS, keepAwake } from './keepAwake';

const note = () => emitNote({ type: 'on', midi: 60, velocity: 80, t: 0, source: 'midi' });

describe('pantalla encendida al practicar', () => {
  const locks: { released: boolean; release: () => Promise<void> }[] = [];
  const request = vi.fn(async () => {
    const lock = { released: false, release: async () => void (lock.released = true) };
    locks.push(lock);
    return lock;
  });

  beforeEach(() => {
    vi.useFakeTimers();
    locks.length = 0;
    request.mockClear();
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  });
  afterEach(() => {
    vi.useRealTimers();
    delete (navigator as { wakeLock?: unknown }).wakeLock;
  });

  it('se mantiene mientras se toca, se suelta tras 10 minutos sin tocar y vuelve con una nota', async () => {
    const stop = keepAwake();
    await vi.advanceTimersByTimeAsync(IDLE_MS - 60_000);
    note();
    await vi.advanceTimersByTimeAsync(IDLE_MS - 60_000);
    expect(locks.map((lock) => lock.released)).toEqual([false]);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(locks[0].released).toBe(true);
    note();
    await vi.advanceTimersByTimeAsync(0);
    expect(locks.map((lock) => lock.released)).toEqual([true, false]);
    stop();
    expect(locks[1].released).toBe(true);
    note();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('si se sale antes de que el navegador conteste, no se queda encendida', async () => {
    keepAwake()();
    await vi.advanceTimersByTimeAsync(0);
    expect(locks[0].released).toBe(true);
  });

  it('sin permiso o sin soporte no falla', async () => {
    request.mockRejectedValueOnce(new Error('batería baja'));
    const stop = keepAwake();
    await vi.advanceTimersByTimeAsync(0);
    stop();
    delete (navigator as { wakeLock?: unknown }).wakeLock;
    expect(() => keepAwake()()).not.toThrow();
  });
});
