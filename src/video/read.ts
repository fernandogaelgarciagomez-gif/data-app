// Video a partitura: abre el video en el navegador, saca los cuadros y se los pasa a `cascade.ts`.
// Todo pasa en la computadora del alumno: el video no se sube a ningún lado.
import type { HeardNote } from '../mp3/arrange';
import {
  detectNotes,
  fallZone,
  findKeyboards,
  medianFrame,
  notesFromBlocks,
  readFrame,
  rowActivity,
  tuneFallRows,
  zoneBlocks,
  type Frame,
  type FrameReading,
  type Keyboard,
  type ZoneBlock,
} from './cascade';

export const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v';
export const MAX_VIDEO_MB = 200;
export const MAX_VIDEO_MINUTES = 6;
/** Cuadros por segundo que se leen: 20 alcanza para corcheas a 150 BPM. */
export const VIDEO_FPS = 20;
const MAX_WIDTH = 480;
const BACKGROUND_FRAMES = 41;
/** Con menos notas leídas de los bloques que caen, se usa la lectura de las teclas encendidas. */
const MIN_BLOCK_NOTES = 4;

export type VideoStage = 'abriendo' | 'buscando-teclado' | 'leyendo' | 'listo';

export type VideoReading = {
  /**
   * Teclados encontrados, el más probable primero, y las notas de cada uno. `byBlocks`: se leyeron de los bloques
   * completos en la zona de caída (lo más preciso); si no, de las teclas encendidas y la fila de encima del teclado.
   * `handsByColor`: las manos salen del color de los bloques.
   */
  keyboards: { keyboard: Keyboard; notes: HeardNote[]; byBlocks: boolean; handsByColor: boolean }[];
  /** Un cuadro sin notas, para mostrar dónde se encontró el teclado. */
  background: Frame;
  seconds: number;
};

function waitFor(video: HTMLVideoElement, event: 'loadedmetadata' | 'seeked' | 'loadeddata'): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      video.removeEventListener(event, done);
      video.removeEventListener('error', fail);
      resolve();
    };
    const fail = () => {
      video.removeEventListener(event, done);
      video.removeEventListener('error', fail);
      reject(new Error('El navegador no pudo abrir este video. Prueba con un MP4 o WebM.'));
    };
    video.addEventListener(event, done);
    video.addEventListener('error', fail);
  });
}

async function seek(video: HTMLVideoElement, seconds: number): Promise<void> {
  if (Math.abs(video.currentTime - seconds) < 1e-4) return;
  const seeked = waitFor(video, 'seeked');
  video.currentTime = seconds;
  await seeked;
}

async function openVideo(file: File): Promise<{ video: HTMLVideoElement; url: string; seconds: number }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const loaded = waitFor(video, 'loadeddata');
  video.src = url;
  await loaded;
  // Los WebM grabados en el navegador no dicen cuánto duran hasta que se busca el final
  if (!Number.isFinite(video.duration)) {
    await seek(video, 1e7);
    await seek(video, 0);
  }
  return { video, url, seconds: video.duration };
}

/** Lee un video de notas que caen y devuelve las notas de cada teclado que encontró. */
export async function readCascadeVideo(file: File, onProgress: (stage: VideoStage, fraction: number) => void): Promise<VideoReading> {
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`El video pesa más de ${MAX_VIDEO_MB} MB.`);
  onProgress('abriendo', 0);
  const { video, url, seconds } = await openVideo(file);
  try {
    if (!Number.isFinite(seconds) || seconds <= 0) throw new Error('No se pudo saber cuánto dura el video.');
    if (seconds > MAX_VIDEO_MINUTES * 60) throw new Error(`El video dura más de ${MAX_VIDEO_MINUTES} minutos. Recórtalo a la parte que quieres aprender.`);
    const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    const grab = (): Frame => {
      context.drawImage(video, 0, 0, width, height);
      return context.getImageData(0, 0, width, height);
    };

    // 1. Fondo y teclado, con unos cuadros repartidos en todo el video
    onProgress('buscando-teclado', 0);
    const samples: Frame[] = [];
    for (let i = 0; i < BACKGROUND_FRAMES; i++) {
      await seek(video, ((i + 0.5) / BACKGROUND_FRAMES) * seconds);
      samples.push(grab());
      onProgress('buscando-teclado', (i + 1) / BACKGROUND_FRAMES);
    }
    const background = medianFrame(samples);
    const activity = rowActivity(samples, background);
    const keyboards = findKeyboards(background, activity)
      .slice(0, 3)
      .map((keyboard) => tuneFallRows(keyboard, samples, background));
    const zones = keyboards.map((keyboard) => fallZone(keyboard, activity));
    if (keyboards.length === 0) {
      throw new Error('No se encontró un teclado en el video. Funciona con videos de notas que caen sobre un teclado dibujado (tipo Synthesia).');
    }

    // 2. Cada tecla en cada cuadro: su color y si tiene un bloque encima
    const total = Math.floor(seconds * VIDEO_FPS);
    const readings: FrameReading[][] = keyboards.map(() => []);
    const blocks: ZoneBlock[][][] = keyboards.map(() => []);
    for (let f = 0; f < total; f++) {
      await seek(video, f / VIDEO_FPS);
      const frame = grab();
      keyboards.forEach((keyboard, k) => {
        readings[k].push(readFrame(frame, background, keyboard));
        const zone = zones[k];
        if (zone) blocks[k].push(zoneBlocks(frame, background, keyboard, zone));
      });
      if (f % 10 === 0) onProgress('leyendo', f / total);
    }
    onProgress('listo', 1);
    return {
      keyboards: keyboards.map((keyboard, k) => {
        const zone = zones[k];
        const byBlocks = zone ? notesFromBlocks(blocks[k], keyboard, zone, VIDEO_FPS) : null;
        if (byBlocks && byBlocks.notes.length >= MIN_BLOCK_NOTES) return { keyboard, notes: byBlocks.notes, byBlocks: true, handsByColor: byBlocks.handsByColor };
        return { keyboard, notes: detectNotes(readings[k], keyboard.keys, VIDEO_FPS), byBlocks: false, handsByColor: false };
      }),
      background,
      seconds,
    };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
