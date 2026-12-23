// Qué tan lista está la app para usarse sin internet: la app misma (lo guarda el service worker al instalarse)
// y las muestras del piano, que vienen de otro sitio y se guardan aparte.
import { SAMPLE_URLS } from '../audio/piano';

/** Debe coincidir con el `cacheName` de vite.config.ts. */
const PIANO_CACHE = 'piano-salamander';
const MP3_CACHE = 'mp3-a-piano';
/** Los archivos de MP3 a piano en esta versión; lo escribe vite.config.ts al compilar (no existe en `pnpm dev`). */
const MP3_LIST = '/mp3-a-piano.json';

export type OfflineStatus = {
  /** El navegador tiene service worker y Cache Storage (no en ventanas privadas de algunos navegadores). */
  supported: boolean;
  /** La app quedó guardada por el service worker. */
  app: boolean;
  /** Muestras del piano guardadas, de `pianoTotal`. */
  piano: number;
  pianoTotal: number;
  /** MP3 a piano está guardado completo, en la versión actual. */
  mp3: boolean;
  /** El navegador prometió no borrar el progreso para liberar espacio (`keepProgress`). */
  kept: boolean;
};

/**
 * Pide al navegador que no borre lo guardado (progreso, partituras propias, la app) cuando al disco le falte espacio.
 * Chrome lo concede solo, sin preguntar, a los sitios instalados o muy usados; por eso se pide en cada visita.
 */
export async function keepProgress(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}

async function progressKept(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
}

export async function offlineStatus(): Promise<OfflineStatus> {
  const pianoTotal = SAMPLE_URLS.length;
  const kept = await progressKept();
  if (!('serviceWorker' in navigator) || typeof caches === 'undefined') return { supported: false, app: false, piano: 0, pianoTotal, mp3: false, kept };
  const names = await caches.keys();
  // Activo, no solo registrado: mientras descarga (unos 25 s la primera vez) todavía no abre sin internet
  const app = names.some((name) => name.startsWith('workbox-precache')) && Boolean((await navigator.serviceWorker.getRegistration())?.active);
  let piano = 0;
  if (names.includes(PIANO_CACHE)) {
    const cache = await caches.open(PIANO_CACHE);
    const saved = new Set((await cache.keys()).map((request) => request.url));
    piano = SAMPLE_URLS.filter((url) => saved.has(url)).length;
  }
  return { supported: true, app, piano, pianoTotal, mp3: await mp3Saved().catch(() => false), kept };
}

/**
 * Descarga y guarda las muestras del piano que falten, en el mismo caché que usa el service worker
 * (así funciona aunque el service worker todavía no controle la página). Devuelve cuántas fallaron.
 */
export async function preparePiano(onProgress: (done: number, total: number) => void): Promise<number> {
  const cache = await caches.open(PIANO_CACHE);
  const saved = new Set((await cache.keys()).map((request) => request.url));
  let done = 0;
  let failed = 0;
  await Promise.all(
    SAMPLE_URLS.map(async (url) => {
      try {
        if (!saved.has(url)) await cache.add(new Request(url, { mode: 'cors' }));
      } catch {
        failed++;
      }
      onProgress(++done, SAMPLE_URLS.length);
    }),
  );
  return failed;
}

async function mp3Files(): Promise<string[]> {
  const response = await fetch(MP3_LIST);
  if (!response.ok) throw new Error('No se encontró la lista de MP3 a piano');
  return (await response.json()) as string[];
}

const savedPaths = async (cache: Cache) => new Set((await cache.keys()).map((request) => new URL(request.url).pathname));

async function mp3Saved(): Promise<boolean> {
  const files = await mp3Files();
  const saved = await savedPaths(await caches.open(MP3_CACHE));
  return files.every((file) => saved.has(file));
}

/** Guarda MP3 a piano para usarlo sin internet y borra lo que quedó de versiones anteriores. */
export async function prepareMp3(): Promise<void> {
  const files = await mp3Files();
  const cache = await caches.open(MP3_CACHE);
  const saved = await savedPaths(cache);
  await cache.addAll(files.filter((file) => !saved.has(file)));
  await Promise.all([...saved].filter((path) => !files.includes(path)).map((path) => cache.delete(path, { ignoreVary: true })));
}
