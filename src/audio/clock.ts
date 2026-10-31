// Reloj de la app (docs/modulos/04-metronomo.md): metrónomo y eventos programados con Tone.Transport,
// que agenda en el reloj de audio y no se desfasa como setInterval.
import * as Tone from 'tone';
import { hasMidiOutput, sendDrumToKeyboard } from '../midi/connection';
import { clickToMidi, type BeatState, type ClickKind, type MetronomeSound, type Subdivision } from '../practice/metronome';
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
  /** Acento, normal o silencio de cada pulso del compás; se lee en cada pulso, así un cambio se oye al momento. */
  beatState?: (beatInBar: number) => BeatState;
  /** Compases que no suenan (compases mudos); también se lee en cada pulso. */
  barMuted?: (bar: number) => boolean;
};

export type ClockStart = {
  /** Momento del primer pulso, en el reloj de performance.now() (el mismo de las notas tocadas). */
  startPerf: number;
  /** Lo mismo en el reloj de audio, para programar eventos con scheduleAt. */
  startAudio: number;
  /** Se llamó a stopClock (u otro startClock) mientras este arrancaba: el reloj no quedó corriendo. */
  cancelled?: boolean;
};

/** Cada arranque y cada paro cambia este número; un arranque que se quedó atrás ya no enciende el reloj. */
let generation = 0;

let clickVolume: Tone.Volume | null = null;
let volumePercent = 70;
let muted = false;
const timers = new Set<number>();

/** Un sonido del metrónomo en la laptop: toca un golpe en `time` (reloj de audio). */
type Voice = (time: number, kind: ClickKind) => void;
const voices = new Map<string, Voice>();
const VELOCITY: Record<ClickKind, number> = { accent: 1, beat: 0.7, sub: 0.35 };
const short = (decay: number) => ({ attack: 0.001, decay, sustain: 0, release: 0.01 });

function clickOutput(): Tone.Volume {
  clickVolume ??= new Tone.Volume(percentToDb(volumePercent)).toDestination();
  return clickVolume;
}

/** Sintetiza cada sonido con Tone.js; se crea la primera vez que se usa. */
function makeVoice(sound: MetronomeSound): Voice {
  const out = clickOutput();
  switch (sound) {
    case 'madera': {
      const synth = new Tone.MembraneSynth({ pitchDecay: 0.008, octaves: 2, oscillator: { type: 'sine' }, envelope: short(0.07) }).connect(out);
      return (time, kind) => synth.triggerAttackRelease(kind === 'accent' ? 'A5' : 'E5', 0.05, time, VELOCITY[kind]);
    }
    case 'claves': {
      const synth = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: short(0.05) }).connect(out);
      return (time, kind) => synth.triggerAttackRelease(kind === 'accent' ? 'E7' : 'B6', 0.04, time, VELOCITY[kind]);
    }
    case 'cencerro': {
      // Como el cencerro de las cajas de ritmo: dos ondas cuadradas desafinadas por un filtro de banda
      const filter = new Tone.Filter(900, 'bandpass').connect(out);
      const low = new Tone.Synth({ oscillator: { type: 'square' }, envelope: short(0.22) }).connect(filter);
      const high = new Tone.Synth({ oscillator: { type: 'square' }, envelope: short(0.22) }).connect(filter);
      return (time, kind) => {
        const base = kind === 'accent' ? 620 : 540;
        low.triggerAttackRelease(base, 0.15, time, VELOCITY[kind]);
        high.triggerAttackRelease(base * 1.48, 0.15, time, VELOCITY[kind]);
      };
    }
    case 'baquetas': {
      const filter = new Tone.Filter(2500, 'highpass').connect(out);
      const noise = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: short(0.025) }).connect(filter);
      const knock = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: short(0.02) }).connect(out);
      return (time, kind) => {
        noise.triggerAttackRelease(0.02, time, VELOCITY[kind]);
        knock.triggerAttackRelease(kind === 'accent' ? 'A5' : 'D5', 0.02, time, VELOCITY[kind] * 0.6);
      };
    }
    case 'tambor': {
      const drum = new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 6, envelope: short(0.25) }).connect(out);
      const filter = new Tone.Filter(6000, 'highpass').connect(out);
      const hat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: short(0.03) }).connect(filter);
      return (time, kind) => {
        if (kind === 'sub') hat.triggerAttackRelease(0.03, time, 0.4);
        else drum.triggerAttackRelease(kind === 'accent' ? 'C2' : 'G2', 0.1, time, VELOCITY[kind]);
      };
    }
    case 'hihat': {
      const filter = new Tone.Filter(7000, 'highpass').connect(out);
      const closed = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: short(0.04) }).connect(filter);
      const open = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: short(0.18) }).connect(filter);
      return (time, kind) => (kind === 'accent' ? open : closed).triggerAttackRelease(kind === 'accent' ? 0.15 : 0.03, time, VELOCITY[kind]);
    }
    case 'campana': {
      const bell = new Tone.FMSynth({ harmonicity: 3.01, modulationIndex: 12, envelope: short(0.35), modulationEnvelope: short(0.2) }).connect(out);
      return (time, kind) => bell.triggerAttackRelease(kind === 'accent' ? 'E6' : 'A5', 0.1, time, VELOCITY[kind] * 0.8);
    }
    case 'electronico':
    default: {
      const synth = new Tone.Synth({ oscillator: { type: 'square' }, envelope: short(0.045) }).connect(out);
      return (time, kind) => synth.triggerAttackRelease(kind === 'accent' ? 'C7' : kind === 'beat' ? 'G6' : 'C6', 0.03, time, VELOCITY[kind]);
    }
  }
}

/**
 * La voz de un sonido. La vista previa usa voces aparte para no cruzarse con el reloj, y cada voz agenda sus golpes
 * en orden: Tone.js rechaza un golpe anterior al último que ya agendó.
 */
function voice(sound: MetronomeSound, preview = false): Voice {
  const key = `${sound}${preview ? ':vista' : ''}`;
  let found = voices.get(key);
  if (!found) {
    const play = makeVoice(sound);
    let last = 0;
    found = (time, kind) => {
      const at = Math.max(time, last + 0.005);
      last = at;
      play(at, kind);
    };
    voices.set(key, found);
  }
  return found;
}

const percentToDb = (percent: number) => (percent <= 0 ? -Infinity : 20 * Math.log10(percent / 100));

/** Volumen del metrónomo, 0–100, independiente del de la música. */
export function setClickVolume(percent: number): void {
  volumePercent = percent;
  if (clickVolume) clickVolume.volume.value = percentToDb(percent);
}

function playClick(time: number, kind: ClickKind, perfTime = clockPerf(time), preview = false): void {
  // El clic sigue la salida y el sonido elegidos; si el teclado no está conectado, suena en la laptop.
  const { output: route, sound } = useSettingsStore.getState().metronome;
  const targets = soundTargets('mouse', route, hasMidiOutput());
  if (targets.laptop) voice(sound, preview)(time, kind);
  if (targets.keyboard) {
    const hit = clickToMidi(kind, volumePercent, sound);
    // Se agenda en el mismo momento en que se oiría en la laptop, para que el reloj de la práctica no cambie.
    if (hit) sendDrumToKeyboard(hit.note, hit.velocity, perfTime);
  }
}

/** Toca un acento y dos pulsos con el sonido elegido, para escucharlo antes de usarlo. */
export async function previewClick(): Promise<void> {
  await unlockAudio();
  const now = Tone.now() + 0.05;
  (['accent', 'beat', 'beat'] as ClickKind[]).forEach((kind, i) => playClick(now + i * 0.35, kind, audioToPerf(now + i * 0.35), true));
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

/** Ejecuta `fn` en el momento `perfTime` del reloj de performance.now() (el de las notas tocadas). */
function atPerfTime(perfTime: number, fn: () => void): void {
  const timer = window.setTimeout(() => {
    timers.delete(timer);
    fn();
  }, Math.max(0, perfTime - performance.now()));
  timers.add(timer);
}

const SUBDIVISION_NOTATION: Record<Subdivision, string> = { 1: '4n', 2: '8n', 3: '8t', 4: '16n' };

/** Arranca el metrónomo. Detiene cualquier reloj anterior. */
export async function startClock(plan: ClockPlan): Promise<ClockStart> {
  const run = ++generation;
  await unlockAudio();
  // Si mientras se activaba el audio alguien detuvo o volvió a arrancar el reloj, este arranque ya no cuenta
  if (run !== generation) return { startPerf: 0, startAudio: 0, cancelled: true };
  haltTransport();
  muted = plan.muted ?? false;
  const transport = Tone.getTransport();
  const subdivision = plan.subdivision ?? 1;
  transport.bpm.value = plan.bpm;

  let tick = 0;
  transport.scheduleRepeat(
    (time) => {
      const click = Math.floor(tick / subdivision);
      const beatInBar = click % plan.clicksPerBar;
      const silentBar = muted || (plan.barMuted?.(Math.floor(click / plan.clicksPerBar)) ?? false);
      if (tick % subdivision === 0) {
        const state = plan.beatState?.(beatInBar) ?? (beatInBar === 0 ? 'accent' : 'beat');
        if (!silentBar && state !== 'mute') playClick(time, state);
        if (plan.onClick) {
          // La pantalla se entera cuando el clic sale por las bocinas (ya con la latencia de salida), no antes
          const perfTime = clockPerf(time);
          atPerfTime(perfTime, () => plan.onClick?.(click, perfTime));
        }
      } else if (!silentBar) {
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
  generation++;
  haltTransport();
}

function haltTransport(): void {
  const transport = Tone.getTransport();
  transport.stop();
  transport.cancel();
  timers.forEach((timer) => window.clearTimeout(timer));
  timers.clear();
}
