import { describe, expect, it } from 'vitest';
import { BPM_MAX, BPM_MIN, clampBpm, clicksPerBar, clickToMidi, meterFrom, naturalSubdivision, tapTempo } from './metronome';

describe('metrónomo', () => {
  it('limita el tempo a 40–200 BPM y lo redondea', () => {
    expect(clampBpm(10)).toBe(BPM_MIN);
    expect(clampBpm(500)).toBe(BPM_MAX);
    expect(clampBpm(90.6)).toBe(91);
  });

  it('marca los pulsos de cada compás; 6/8 en dos tiempos con tresillos', () => {
    expect(clicksPerBar('2/4')).toBe(2);
    expect(clicksPerBar('3/4')).toBe(3);
    expect(clicksPerBar('4/4')).toBe(4);
    expect(clicksPerBar('6/8')).toBe(2);
    expect(naturalSubdivision('6/8')).toBe(3);
    expect(naturalSubdivision('3/4')).toBe(2);
  });

  it('lee el compás del MusicXML y usa 4/4 si no lo conoce', () => {
    expect(meterFrom(3, 4)).toBe('3/4');
    expect(meterFrom(6, 8)).toBe('6/8');
    expect(meterFrom(5, 4)).toBe('4/4');
  });

  it('calcula el tap tempo con los últimos cuatro toques', () => {
    expect(tapTempo([1000])).toBeNull();
    expect(tapTempo([0, 500, 1000, 1500])).toBe(120);
    // Solo cuentan los últimos 4: los primeros toques lentos no afectan
    expect(tapTempo([0, 1000, 2000, 2500, 3000, 3500])).toBe(120);
  });

  it('el clic por MIDI usa la campana en el tiempo 1 y el clic en los demás, con la fuerza del volumen', () => {
    expect(clickToMidi('accent', 100)).toEqual({ note: 34, velocity: 120 });
    expect(clickToMidi('beat', 100)).toEqual({ note: 33, velocity: 100 });
    expect(clickToMidi('beat', 50)).toEqual({ note: 33, velocity: 50 });
    expect(clickToMidi('sub', 1)?.velocity).toBe(1);
    expect(clickToMidi('accent', 0)).toBeNull();
  });

  it('una pausa de más de 2 s reinicia el tap tempo', () => {
    expect(tapTempo([0, 600, 1200, 5000])).toBeNull();
    expect(tapTempo([0, 600, 1200, 5000, 6000])).toBe(60);
  });
});
