// Video a partitura: abre el video en el navegador, saca los cuadros y se los pasa a `cascade.ts`.
// Todo pasa en la computadora del alumno: el video no se sube a ningún lado.
import type { HeardNote } from '../mp3/arrange';
import {
  changedShare,
  detectNotes,
  fallZone,
  findKeyboards,
  keyboardVisible,
  medianFrame,
  notesFromBlocks,
  readFrame,
  rowActivity,
  tuneFallRows,
  zoneBlocks,
  type Frame,
  type FallZone,
  type FrameReading,
  type Keyboard,
  type ZoneBlock,
} from './cascade';
import { UserError } from '../errors';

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
   * `handsByColor`: las manos salen del color de los bloques. `zone` y `speed` (píxeles por cuadro leído): dónde y qué
   * tan rápido caen los bloques, para revisar la lectura contra el video.
   */
  keyboards: { keyboard: Keyboard; notes: HeardNote[]; byBlocks: boolean; handsByColor: boolean; zone: FallZone | null; speed: number | null }[];
  /** Un cuadro sin notas, para mostrar dónde se encontró el teclado. */
  background: Frame;
  seconds: number;
  /** El fondo del video cambia (varias imágenes): se leyó por tramos y puede tener más errores. */
  changingBackground: boolean;
};

/** De dónde salen los cuadros: el `<video>` del navegador o, en las pruebas y mediciones, cuadros ya guardados. */
export type FrameSource = { seconds: number; frame: (seconds: number) => Promise<Frame> };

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
      // Un MP4 también falla si viene en un formato que el navegador no trae (H.265, por ejemplo, en algunos de TikTok)
      reject(new UserError('El navegador no pudo abrir este video. Prueba con un MP4 (H.264) o WebM, o conviértelo a uno de esos formatos.'));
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

/** Con menos cuadros de muestra que estos donde se vea el teclado, se usan todos. */
const MIN_SCENE_SAMPLES = 9;
/** Si en el cuadro de muestra típico cambia más que esta parte de lo de encima del teclado, el fondo no es uno solo. */
const CHANGING_SHARE = 0.4;
/** Con fondo que cambia: cuántos cuadros se miran como mucho para partirlo en tramos (uno por segundo si alcanzan). */
const MAX_SEGMENT_SAMPLES = 240;
/** Entre dos cuadros seguidos de esos, más que esta parte distinta es otro fondo (o la transición entre dos). */
const CUT_SHARE = 0.25;
/** Un tramo con menos cuadros que estos no alcanza para sacar su fondo: suele ser la transición entre dos imágenes. */
const MIN_SEGMENT_SAMPLES = 3;

export type Scene = { background: Frame; keyboards: Keyboard[]; zones: (FallZone | null)[]; changing: boolean };

/**
 * Con los cuadros de muestra: el fondo sin notas, los teclados (el más probable primero) y la zona donde caen los
 * bloques de cada uno. Los cuadros donde no se ve el teclado (intro, final, transiciones) solo sirven para encontrarlo:
 * el fondo, el movimiento y el color de los bloques salen de los demás. `changing`: el fondo no es uno solo.
 */
export function findScene(samples: Frame[]): Scene {
  let background = medianFrame(samples);
  let scene = samples;
  const first = findKeyboards(background, rowActivity(samples, background))[0];
  if (first) {
    const visible = samples.filter((frame) => keyboardVisible(frame, background, first));
    if (visible.length >= MIN_SCENE_SAMPLES && visible.length < samples.length) {
      scene = visible;
      background = medianFrame(scene);
    }
  }
  const activity = rowActivity(scene, background);
  const keyboards = findKeyboards(background, activity)
    .slice(0, 3)
    .map((keyboard) => tuneFallRows(keyboard, scene, background));
  const zones = keyboards.map((keyboard) => fallZone(keyboard, activity, background));
  let changing = false;
  if (keyboards.length > 0) {
    const top = zones[0]?.top ?? 0;
    const bottom = zones[0]?.bottom ?? keyboards[0].top - 4;
    const shares = scene.map((frame) => changedShare(frame, background, top, bottom)).sort((a, b) => a - b);
    changing = shares[Math.floor(shares.length / 2)] > CHANGING_SHARE;
  }
  return { background, keyboards, zones, changing };
}

/** Un tramo del video con el mismo fondo, de `from` a `to` segundos. */
type Segment = { from: number; to: number; background: Frame };

/**
 * Video con varias imágenes de fondo (una por canción, por ejemplo): se mira un cuadro por segundo, se parte donde dos
 * seguidos son muy distintos y cada tramo saca su propio fondo. El teclado es el mismo en todos; el color de los
 * bloques y la zona de caída salen del tramo más largo. Un tramo muy corto (la transición) usa su cuadro como fondo:
 * ahí no se lee nada, y las notas que lo cruzan salen de los cuadros de antes y después.
 */
async function splitByBackground(
  source: FrameSource,
  scene: Scene,
  onProgress: (fraction: number) => void,
): Promise<{ segments: Segment[]; keyboards: Keyboard[]; zones: (FallZone | null)[]; background: Frame }> {
  const count = Math.max(1, Math.min(MAX_SEGMENT_SAMPLES, Math.floor(source.seconds)));
  const step = source.seconds / count;
  const above = scene.keyboards[0].top - 4;
  const frames: Frame[] = [];
  for (let i = 0; i < count; i++) {
    frames.push(await source.frame((i + 0.5) * step));
    onProgress((i + 1) / count);
  }
  const runs: number[][] = [];
  frames.forEach((frame, i) => {
    if (i > 0 && changedShare(frame, frames[i - 1], 0, above) <= CUT_SHARE) runs[runs.length - 1].push(i);
    else runs.push([i]);
  });
  const backgrounds = runs.map((run) => (run.length >= MIN_SEGMENT_SAMPLES ? medianFrame(run.map((i) => frames[i])) : frames[run[0]]));
  // El color de los bloques y la zona, con el tramo más largo
  const longest = runs.reduce((best, run, r) => (run.length > runs[best].length ? r : best), 0);
  const samples = runs[longest].map((i) => frames[i]);
  const activity = rowActivity(samples, backgrounds[longest]);
  const keyboards = scene.keyboards.map((found) => {
    const keyboard: Keyboard = { top: found.top, blackBottom: found.blackBottom, keys: found.keys, whiteWidth: found.whiteWidth, score: found.score };
    return tuneFallRows(keyboard, samples, backgrounds[longest]);
  });
  const zones = keyboards.map((keyboard) => fallZone(keyboard, activity, backgrounds[longest]));
  const segments = runs.map((run, r) => ({ from: run[0] * step, to: (run[run.length - 1] + 1) * step, background: backgrounds[r] }));
  return { segments, keyboards, zones, background: backgrounds[longest] };
}

/** Lee los cuadros de un video de notas que caen y devuelve las notas de cada teclado que encontró. */
export async function readFrames(source: FrameSource, onProgress: (stage: VideoStage, fraction: number) => void): Promise<VideoReading> {
  const { seconds } = source;
  // 1. Fondo y teclado, con unos cuadros repartidos en todo el video
  onProgress('buscando-teclado', 0);
  const samples: Frame[] = [];
  for (let i = 0; i < BACKGROUND_FRAMES; i++) {
    samples.push(await source.frame(((i + 0.5) / BACKGROUND_FRAMES) * seconds));
    onProgress('buscando-teclado', ((i + 1) / BACKGROUND_FRAMES) * 0.5);
  }
  const scene = findScene(samples);
  if (scene.keyboards.length === 0) {
    throw new UserError('No se encontró un teclado en el video. Funciona con videos de notas que caen sobre un teclado dibujado (tipo Synthesia).');
  }
  let { background, keyboards, zones } = scene;
  let segments: Segment[] = [{ from: 0, to: Infinity, background }];
  if (scene.changing) {
    ({ segments, keyboards, zones, background } = await splitByBackground(source, scene, (fraction) => onProgress('buscando-teclado', 0.5 + fraction * 0.5)));
  }
  onProgress('buscando-teclado', 1);

  // 2. Cada tecla en cada cuadro: su color y si tiene un bloque encima
  const total = Math.floor(seconds * VIDEO_FPS);
  const readings: FrameReading[][] = keyboards.map(() => []);
  const blocks: ZoneBlock[][][] = keyboards.map(() => []);
  let current = 0;
  for (let f = 0; f < total; f++) {
    const frame = await source.frame(f / VIDEO_FPS);
    while (current + 1 < segments.length && f / VIDEO_FPS >= segments[current].to) current++;
    const behind = segments[current].background;
    keyboards.forEach((keyboard, k) => {
      readings[k].push(readFrame(frame, behind, keyboard));
      const zone = zones[k];
      // En la intro, el final o una transición no se ve el teclado: lo que haya ahí no son bloques
      if (zone) blocks[k].push(keyboardVisible(frame, behind, keyboard) ? zoneBlocks(frame, behind, keyboard, zone) : []);
    });
    if (f % 10 === 0) onProgress('leyendo', f / total);
  }
  onProgress('listo', 1);
  return {
    keyboards: keyboards.map((keyboard, k) => {
      const zone = zones[k];
      const byBlocks = zone ? notesFromBlocks(blocks[k], keyboard, zone, VIDEO_FPS) : null;
      if (byBlocks && byBlocks.notes.length >= MIN_BLOCK_NOTES) return { keyboard, notes: byBlocks.notes, byBlocks: true, handsByColor: byBlocks.handsByColor, zone, speed: byBlocks.speed };
      return { keyboard, notes: detectNotes(readings[k], keyboard.keys, VIDEO_FPS), byBlocks: false, handsByColor: false, zone, speed: null };
    }),
    background,
    seconds,
    changingBackground: scene.changing,
  };
}

/** Lee un video de notas que caen y devuelve las notas de cada teclado que encontró. */
export async function readCascadeVideo(file: File, onProgress: (stage: VideoStage, fraction: number) => void): Promise<VideoReading> {
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new UserError(`El video pesa más de ${MAX_VIDEO_MB} MB.`);
  onProgress('abriendo', 0);
  const { video, url, seconds } = await openVideo(file);
  try {
    if (!Number.isFinite(seconds) || seconds <= 0) throw new UserError('No se pudo saber cuánto dura el video.');
    if (seconds > MAX_VIDEO_MINUTES * 60) throw new UserError(`El video dura más de ${MAX_VIDEO_MINUTES} minutos. Recórtalo a la parte que quieres aprender.`);
    const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    const frame = async (at: number): Promise<Frame> => {
      await seek(video, at);
      context.drawImage(video, 0, 0, width, height);
      return context.getImageData(0, 0, width, height);
    };
    return await readFrames({ seconds, frame }, onProgress);
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
