import * as Tone from 'tone';
import { useAudioStore } from '../state/audioStore';

// Muestras Salamander Grand Piano (CC-BY 3.0, Alexander Holm), alojadas por el proyecto Tone.js.
// El service worker las guarda la primera vez que suenan con internet (vite.config.ts); Ajustes → Sin internet las descarga todas.
const SAMPLES_URL = 'https://tonejs.github.io/audio/salamander/';
const SAMPLE_NOTES = ['A0', 'C1', 'D#1', 'F#1', 'A1', 'C2', 'D#2', 'F#2', 'A2', 'C3', 'D#3', 'F#3', 'A3', 'C4', 'D#4', 'F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5', 'C6', 'D#6', 'F#6', 'A6', 'C7', 'D#7', 'F#7', 'A7', 'C8'];
const SAMPLE_FILES = Object.fromEntries(SAMPLE_NOTES.map((note) => [note, `${note.replace('#', 's')}.mp3`]));
/** Direcciones de las 30 muestras, para guardarlas antes de quedarse sin internet. */
export const SAMPLE_URLS = Object.values(SAMPLE_FILES).map((file) => `${SAMPLES_URL}${file}`);

let sampler: Tone.Sampler | null = null;
let synth: Tone.PolySynth | null = null;
let starting: Promise<void> | null = null;

const setStatus = (piano: ReturnType<typeof useAudioStore.getState>['piano']) => useAudioStore.setState({ piano });

function ensureSynth(): Tone.PolySynth {
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.005, decay: 0.3, sustain: 0.25, release: 0.8 },
    }).toDestination();
    synth.volume.value = -8;
  }
  return synth;
}

/** El navegador solo deja sonar audio después de un gesto del usuario. Se llama en el primer clic o tecla. */
export function unlockAudio(): Promise<void> {
  // Si el primer intento fue sin gesto (una nota del piano) o la laptop se durmió, el audio quedó en pausa: cada clic o tecla
  // lo vuelve a intentar. Sin esto, el metrónomo se quedaba esperando para siempre.
  if (starting) return Tone.getContext().state === 'running' ? starting : Promise.all([starting, Tone.start()]).then(() => {});
  starting = Tone.start().then(() => {
    ensureSynth();
    setStatus('loading');
    sampler = new Tone.Sampler({
      urls: SAMPLE_FILES,
      baseUrl: SAMPLES_URL,
      release: 1.2,
      onload: () => setStatus('ready'),
      onerror: () => {
        sampler?.dispose();
        sampler = null;
        setStatus('synth');
      },
    }).toDestination();
  });
  return starting;
}

function instrument(): Tone.Sampler | Tone.PolySynth | null {
  if (Tone.getContext().state !== 'running') return null;
  return sampler?.loaded ? sampler : ensureSynth();
}

export function pianoNoteOn(midi: number, velocity: number): void {
  instrument()?.triggerAttack(Tone.Frequency(midi, 'midi').toNote(), Tone.now(), Math.max(0.05, velocity / 127));
}

export function pianoNoteOff(midi: number): void {
  const note = Tone.Frequency(midi, 'midi').toNote();
  // Se suelta en los dos por si la nota empezó en el sintetizador antes de que cargaran las muestras.
  if (sampler?.loaded) sampler.triggerRelease(note, Tone.now());
  synth?.triggerRelease(note, Tone.now());
}

/** Volumen general de la laptop, de 0 a 100. */
export function setLaptopVolume(percent: number): void {
  const destination = Tone.getDestination();
  destination.mute = percent <= 0;
  destination.volume.value = percent <= 0 ? -Infinity : 20 * Math.log10(percent / 100);
}
