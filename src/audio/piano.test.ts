// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Como Chrome y Brave: pedir audio sin un clic se queda esperando, y ese primer intento nunca contesta
const tone = vi.hoisted(() => ({ clicked: false, state: 'suspended', destination: { mute: false, volume: { value: 0 } } }));
vi.mock('tone', () => {
  class Instrument {
    volume = { value: 0 };
    loaded = true;
    toDestination() {
      return this;
    }
    dispose() {}
  }
  return {
    start: () => {
      if (!tone.clicked) return new Promise(() => {});
      tone.state = 'running';
      return Promise.resolve();
    },
    getContext: () => tone,
    getDestination: () => tone.destination,
    PolySynth: Instrument,
    Sampler: Instrument,
    Synth: Instrument,
  };
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  tone.clicked = false;
  tone.state = 'suspended';
});
afterEach(() => void vi.useRealTimers());

async function load() {
  return { unlockAudio: (await import('./piano')).unlockAudio, store: (await import('../state/audioStore')).useAudioStore };
}

it('si se pidió sonido antes del primer clic, avisa, y el clic lo activa sin recargar', async () => {
  const { unlockAudio, store } = await load();
  const metronome = vi.fn();
  void unlockAudio().then(metronome);
  await vi.advanceTimersByTimeAsync(1000);
  expect(metronome).not.toHaveBeenCalled();
  expect(store.getState().blocked).toBe(true);

  tone.clicked = true;
  const afterClick = vi.fn();
  void unlockAudio().then(afterClick);
  await vi.advanceTimersByTimeAsync(0);
  expect(afterClick).toHaveBeenCalled();
  expect(store.getState().blocked).toBe(false);
});

it('con el sonido ya permitido no avisa nada', async () => {
  tone.clicked = true;
  const { unlockAudio, store } = await load();
  await unlockAudio();
  await vi.advanceTimersByTimeAsync(1000);
  expect(store.getState().blocked).toBe(false);
});

it('el volumen elegido antes del primer sonido se aplica al activarlo, y después al momento', async () => {
  tone.clicked = true;
  const { setLaptopVolume, unlockAudio } = await import('./piano');
  tone.destination.mute = false;
  setLaptopVolume(0);
  expect(tone.destination.mute).toBe(false);
  await unlockAudio();
  expect(tone.destination.mute).toBe(true);
  setLaptopVolume(100);
  expect(tone.destination).toEqual({ mute: false, volume: { value: 0 } });
});
