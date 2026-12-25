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
let prepared = false;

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

/** Si el audio no arranca en este tiempo, es que el navegador espera un clic. */
const BLOCKED_AFTER_MS = 500;

/**
 * El navegador solo deja sonar audio después de un clic o una tecla de la computadora; las teclas del piano no cuentan. Si se
 * llama antes (al recargar una lección con metrónomo), el primer intento se queda esperando: cada llamada lo vuelve a pedir, sin depender de
 * los anteriores.
 * Antes se guardaba ese primer intento y el metrónomo ya no arrancaba hasta recargar la página.
 */
export function unlockAudio(): Promise<void> {
  if (prepared && Tone.getContext().state === 'running') return Promise.resolve();
  const timer = window.setTimeout(() => useAudioStore.setState({ blocked: true }), BLOCKED_AFTER_MS);
  applyVolume();
  return Tone.start().then(() => {
    window.clearTimeout(timer);
    useAudioStore.setState({ blocked: false });
    prepareInstruments();
  });
}

function prepareInstruments(): void {
  if (prepared) return;
  prepared = true;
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
  volume = percent;
  if (volumeApplied) applyVolume();
}

// Tocar el volumen crea el audio del navegador, que es lento: al abrir la app solo se recuerda, y se aplica al primer sonido
let volume = 80;
let volumeApplied = false;

function applyVolume(): void {
  volumeApplied = true;
  const percent = volume;
  const destination = Tone.getDestination();
  destination.mute = percent <= 0;
  destination.volume.value = percent <= 0 ? -Infinity : 20 * Math.log10(percent / 100);
}
