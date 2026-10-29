// Reloj de la app (docs/modulos/04-metronomo.md): metrónomo y eventos programados con Tone.Transport,
// que agenda en el reloj de audio y no se desfasa como setInterval.
import * as Tone from 'tone';
import type { Subdivision } from '../practice/metronome';
import { unlockAudio } from './piano';

export type ClockPlan = {
  /** Pulsos por minuto. */
  bpm: number;
  clicksPerBar: number;
  /** Subdivisiones audibles por pulso (1 = ninguna). */
  subdivision?: Subdivision;
  /** Llamado cuando suena cada pulso; `perfTime` está en el reloj de performance.now(). */
  onClick?: (click: number, perfTime: number) => void;
};

export type ClockStart = {
  /** Momento del primer pulso, en el reloj de performance.now() (el mismo de las notas tocadas). */
  startPerf: number;
  /** Lo mismo en el reloj de audio, para programar eventos con scheduleAt. */
  startAudio: number;
};

let clickSynth: Tone.Synth | null = null;
let clickVolume: Tone.Volume | null = null;
let volumePercent = 70;
let muted = false;
const timers = new Set<number>();

function ensureClick(): Tone.Synth {
  if (!clickSynth) {
    clickVolume = new Tone.Volume(percentToDb(volumePercent)).toDestination();
    clickVolume.mute = muted;
    clickSynth = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.045, sustain: 0, release: 0.01 },
    }).connect(clickVolume);
  }
  return clickSynth;
}

const percentToDb = (percent: number) => (percent <= 0 ? -Infinity : 20 * Math.log10(percent / 100));

/** Volumen del metrónomo, 0–100, independiente del de la música. */
export function setClickVolume(percent: number): void {
  volumePercent = percent;
  if (clickVolume) clickVolume.volume.value = percentToDb(percent);
}

/** Silencia el clic sin parar el reloj (la práctica sigue con su tiempo). */
export function setClickMuted(value: boolean): void {
  muted = value;
  if (clickVolume) clickVolume.mute = value;
}

function playClick(time: number, kind: 'accent' | 'beat' | 'sub'): void {
  const note = kind === 'accent' ? 'C7' : kind === 'beat' ? 'G6' : 'C6';
  ensureClick().triggerAttackRelease(note, 0.03, time, kind === 'sub' ? 0.35 : kind === 'beat' ? 0.7 : 1);
}

/** Convierte un momento del reloj de audio al reloj de performance.now(), contando la latencia de salida. */
export function audioToPerf(audioTime: number): number {
  const context = Tone.getContext().rawContext as AudioContext;
  const stamp = typeof context.getOutputTimestamp === 'function' ? context.getOutputTimestamp() : null;
  if (stamp?.performanceTime && stamp.contextTime !== undefined) {
    return stamp.performanceTime + (audioTime - stamp.contextTime) * 1000;
  }
  const outputLatency = context.outputLatency || context.baseLatency || 0;
  return performance.now() + (audioTime - context.currentTime + outputLatency) * 1000;
}

/** Ejecuta `fn` cuando el reloj de audio llega a `audioTime` (para la pantalla y para tocar notas). */
export function atAudioTime(audioTime: number, fn: () => void): void {
  const timer = window.setTimeout(() => {
    timers.delete(timer);
    fn();
  }, Math.max(0, (audioTime - Tone.immediate()) * 1000));
  timers.add(timer);
}

const SUBDIVISION_NOTATION: Record<Subdivision, string> = { 1: '4n', 2: '8n', 3: '8t' };

/** Arranca el metrónomo. Detiene cualquier reloj anterior. */
export async function startClock(plan: ClockPlan): Promise<ClockStart> {
  await unlockAudio();
  stopClock();
  const transport = Tone.getTransport();
  const subdivision = plan.subdivision ?? 1;
  transport.bpm.value = plan.bpm;

  let tick = 0;
  transport.scheduleRepeat(
    (time) => {
      const click = Math.floor(tick / subdivision);
      if (tick % subdivision === 0) {
        playClick(time, click % plan.clicksPerBar === 0 ? 'accent' : 'beat');
        if (plan.onClick) {
          const perfTime = audioToPerf(time);
          atAudioTime(time, () => plan.onClick?.(click, perfTime));
        }
      } else {
        playClick(time, 'sub');
      }
      tick++;
    },
    SUBDIVISION_NOTATION[subdivision],
    0,
  );

  const startAudio = Tone.now() + 0.1;
  transport.start(startAudio);
  return { startAudio, startPerf: audioToPerf(startAudio) };
}

/** Cambia el tempo sin detener el metrónomo. */
export function setClockBpm(bpm: number): void {
  Tone.getTransport().bpm.value = bpm;
}

/** Programa `fn` a `seconds` segundos del primer pulso (el tempo no debe cambiar mientras tanto). */
export function scheduleAt(seconds: number, fn: (audioTime: number) => void): void {
  Tone.getTransport().schedule(fn, seconds);
}

export function stopClock(): void {
  const transport = Tone.getTransport();
  transport.stop();
  transport.cancel();
  timers.forEach((timer) => window.clearTimeout(timer));
  timers.clear();
}
