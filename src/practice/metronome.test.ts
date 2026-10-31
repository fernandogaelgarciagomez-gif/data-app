import { describe, expect, it } from 'vitest';
import {
  barMuted,
  beatsPerClick,
  BPM_MAX,
  BPM_MIN,
  clampBpm,
  clicksPerBar,
  clickToMidi,
  meterFrom,
  naturalSubdivision,
  nextBeatState,
  patternFor,
  tapTempo,
  tempoMarking,
  trainerBpm,
} from './metronome';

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
    expect(meterFrom(5, 4)).toBe('5/4');
    expect(meterFrom(7, 8)).toBe('4/4');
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

  it('5/4 marca cinco pulsos y 12/8 cuatro negras con puntillo', () => {
    expect(clicksPerBar('5/4')).toBe(5);
    expect(clicksPerBar('12/8')).toBe(4);
    expect(naturalSubdivision('12/8')).toBe(3);
    expect(beatsPerClick('12/8')).toBe(1.5);
    expect(beatsPerClick('3/4')).toBe(1);
  });

  it('cada sonido usa sus notas de batería por el teclado', () => {
    expect(clickToMidi('accent', 100, 'madera')).toEqual({ note: 76, velocity: 120 });
    expect(clickToMidi('beat', 100, 'madera')?.note).toBe(77);
    expect(clickToMidi('sub', 100, 'tambor')?.note).toBe(42);
  });

  it('el patrón de acentos se ajusta al compás y cambia acento → normal → silencio', () => {
    expect(patternFor(null, 3)).toEqual(['accent', 'beat', 'beat']);
    expect(patternFor(['accent', 'mute'], 3)).toEqual(['accent', 'beat', 'beat']);
    expect(patternFor(['beat', 'accent', 'mute'], 3)).toEqual(['beat', 'accent', 'mute']);
    expect(nextBeatState('accent')).toBe('beat');
    expect(nextBeatState('beat')).toBe('mute');
    expect(nextBeatState('mute')).toBe('accent');
  });

  it('la subida automática sube cada N compases sin pasar de la meta', () => {
    const trainer = { on: true, every: 4, step: 5, target: 100 };
    expect(trainerBpm(80, 3, trainer)).toBe(80);
    expect(trainerBpm(80, 4, trainer)).toBe(85);
    expect(trainerBpm(80, 12, trainer)).toBe(95);
    expect(trainerBpm(80, 40, trainer)).toBe(100);
    expect(trainerBpm(80, 40, { ...trainer, on: false })).toBe(80);
  });

  it('los compases mudos callan en ciclo', () => {
    const silent = { on: true, play: 2, mute: 1 };
    expect([0, 1, 2, 3, 4, 5].map((bar) => barMuted(bar, silent))).toEqual([false, false, true, false, false, true]);
    expect(barMuted(2, { ...silent, on: false })).toBe(false);
  });

  it('nombra el tempo en italiano', () => {
    expect(tempoMarking(50)).toBe('Largo');
    expect(tempoMarking(90)).toBe('Andante');
    expect(tempoMarking(132)).toBe('Allegro');
  });
});
