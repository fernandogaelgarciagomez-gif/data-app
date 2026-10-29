import { describe, expect, it } from 'vitest';
import { CALIBRATION_CLICKS, computeLatency, pairTaps } from './latency';

const BEAT = 666;
const clicks = Array.from({ length: CALIBRATION_CLICKS }, (_, i) => 1000 + i * BEAT);

describe('calibración de latencia', () => {
  it('toques constantes 45 ms tarde dan 45 ms', () => {
    const taps = clicks.map((click) => click + 45);
    const offsets = pairTaps(clicks, taps, BEAT);
    expect(offsets).toHaveLength(CALIBRATION_CLICKS - 4); // los primeros 4 pulsos se ignoran
    expect(computeLatency(offsets)).toEqual({ ok: true, latencyMs: 45, spreadMs: 0, pairs: 8 });
  });

  it('usa la mediana: un toque muy fuera no mueve el resultado', () => {
    const offsets = [40, 50, 45, 55, 48, 52, 260, 47];
    const result = computeLatency(offsets);
    expect(result.ok && result.latencyMs).toBe(49);
  });

  it('ignora toques lejos de cualquier pulso', () => {
    const taps = [...clicks.slice(4).map((click) => click + 30), clicks[6] + BEAT / 2 + 10];
    expect(pairTaps(clicks, taps, BEAT)).toHaveLength(8);
  });

  it('rechaza pocos toques, toques muy dispersos o latencias imposibles', () => {
    expect(computeLatency([40, 50, 45])).toMatchObject({ ok: false, reason: 'pocos' });
    expect(computeLatency([0, 120, -90, 200, 30, -60, 150, 10])).toMatchObject({ ok: false, reason: 'disperso' });
    expect(computeLatency([320, 330, 325, 318, 322, 327])).toMatchObject({ ok: false, reason: 'fuera-de-rango' });
  });
});
