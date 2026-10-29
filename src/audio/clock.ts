// Reloj de la app (docs/modulos/04-metronomo.md): metrónomo y eventos programados con Tone.Transport,
// que agenda en el reloj de audio y no se desfasa como setInterval.
import * as Tone from 'tone';
import { hasMidiOutput, sendDrumToKeyboard } from '../midi/connection';
import { clickToMidi, type ClickKind, type Subdivision } from '../practice/metronome';
import { useSettingsStore } from '../state/settingsStore';
import { unlockAudio } from './piano';
import { soundTargets } from './routing';

export type ClockPlan = {
  /** Pulsos por minuto. */
  bpm: number;
  clicksPerBar: number;
  /** Subdivisiones audibles por pulso (1 = ninguna). */
  subdivision?: Subdivision;
  /** Llamado cuando suena cada pulso; `perfTime` está en el reloj de performance.now(). */
  onClick?: (click: number, perfTime: number) => void;
  /** El reloj corre pero el clic no suena (la práctica con el metrónomo apagado). */
  muted?: boolean;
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

function playClick(time: number, kind: ClickKind): void {
  if (muted) return;
  // El clic sigue la salida elegida para el metrónomo; si el teclado no está conectado, suena en la laptop.
  const targets = soundTargets('mouse', useSettingsStore.getState().metronome.output, hasMidiOutput());
  if (targets.laptop) {
    const note = kind === 'accent' ? 'C7' : kind === 'beat' ? 'G6' : 'C6';
    ensureClick().triggerAttackRelease(note, 0.03, time, kind === 'sub' ? 0.35 : kind === 'beat' ? 0.7 : 1);
  }
  if (targets.keyboard) {
    const hit = clickToMidi(kind, volumePercent);
    // Se agenda en el mismo momento en que se oiría en la laptop, para que el reloj de la práctica no cambie.
    if (hit) sendDrumToKeyboard(hit.note, hit.velocity, clockPerf(time));
  }
}

// Ancla del reloj: la conversión se mide una vez al arrancar y de ahí se cuenta. Medirla en cada pulso
// mete unos milisegundos de variación, porque getOutputTimestamp() se actualiza por bloques de audio.
let anchor = { audio: 0, perf: 0 };

/** Momento de audio → reloj de performance.now(), contado desde el ancla del reloj que está corriendo. */
function clockPerf(audioTime: number): number {
  return anchor.perf + (audioTime - anchor.audio) * 1000;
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
  muted = plan.muted ?? false;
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
          const perfTime = clockPerf(time);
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
  anchor = { audio: startAudio, perf: audioToPerf(startAudio) };
  transport.start(startAudio);
  return { startAudio, startPerf: anchor.perf };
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
