// MP3 a piano, parte del navegador (docs/modulos/07-mp3-a-piano.md): leer el audio y escucharlo con Basic Pitch.
// TensorFlow.js pesa varios MB: se descarga solo cuando el alumno convierte un audio.
import type { HeardNote } from './arrange';
import { UserError } from '../errors';
import { prepareMp3 } from '../pwa/offline';

export const MAX_AUDIO_MB = 20;
export const MAX_AUDIO_MINUTES = 6;
export const AUDIO_ACCEPT = '.mp3,.wav,.m4a,.ogg,audio/*';
const MODEL_URL = '/modelos/basic-pitch/model.json';
const SAMPLE_RATE = 22050; // Basic Pitch trabaja a 22 050 Hz, en mono

export type TranscribeStage = 'leyendo' | 'cargando-modelo' | 'escuchando' | 'listo';

/** Decodifica el archivo y lo pasa a mono a 22 050 Hz. */
async function decode(file: File): Promise<AudioBuffer> {
  if (file.size > MAX_AUDIO_MB * 1024 * 1024) throw new UserError(`El archivo pesa más de ${MAX_AUDIO_MB} MB.`);
  const context = new AudioContext();
  let buffer: AudioBuffer;
  try {
    buffer = await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new UserError('No se pudo leer el audio. Prueba con un MP3, WAV o M4A.');
  } finally {
    void context.close();
  }
  if (buffer.duration > MAX_AUDIO_MINUTES * 60) throw new UserError(`La canción dura más de ${MAX_AUDIO_MINUTES} minutos.`);
  const offline = new OfflineAudioContext(1, Math.ceil(buffer.duration * SAMPLE_RATE), SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = buffer;
  source.connect(offline.destination);
  source.start();
  return offline.startRendering();
}

/** Escucha el audio y devuelve sus notas. `onProgress` recibe la etapa y el avance de 0 a 1. */
export async function transcribe(file: File, onProgress: (stage: TranscribeStage, fraction: number) => void): Promise<{ notes: HeardNote[]; seconds: number }> {
  onProgress('leyendo', 0);
  const audio = await decode(file);
  onProgress('cargando-modelo', 0);
  const { BasicPitch, noteFramesToTime, outputToNotesPoly } = await import('./basicPitch').catch(() => {
    throw new UserError('No se pudo descargar MP3 a piano. La primera vez necesita internet.');
  });
  const model = new BasicPitch(MODEL_URL);
  const frames: number[][] = [];
  const onsets: number[][] = [];
  await model.evaluateModel(
    audio,
    (f, o) => {
      frames.push(...f);
      onsets.push(...o);
    },
    (fraction) => onProgress('escuchando', fraction),
  );
  // Umbrales por defecto de Basic Pitch en Python: ataque 0.5, nota 0.3 y al menos 11 cuadros (unos 128 ms)
  const events = noteFramesToTime(outputToNotesPoly(frames, onsets, 0.5, 0.3, 11));
  onProgress('listo', 1);
  // Ya se descargó para usarlo: se guarda para la próxima vez, aunque no haya internet (en `pnpm dev` no se puede)
  if (typeof caches !== 'undefined') prepareMp3().catch(() => {});
  return {
    seconds: audio.duration,
    notes: events.map((event) => ({ start: event.startTimeSeconds, duration: event.durationSeconds, midi: event.pitchMidi, amplitude: event.amplitude })),
  };
}
