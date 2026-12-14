// Qué tan lista está la app para usarse sin internet: la app misma (lo guarda el service worker al instalarse)
// y las muestras del piano, que vienen de otro sitio y se guardan aparte.
import { SAMPLE_URLS } from '../audio/piano';

/** Debe coincidir con el `cacheName` de vite.config.ts. */
const PIANO_CACHE = 'piano-salamander';

export type OfflineStatus = {
  /** El navegador tiene service worker y Cache Storage (no en ventanas privadas de algunos navegadores). */
  supported: boolean;
  /** La app quedó guardada por el service worker. */
  app: boolean;
  /** Muestras del piano guardadas, de `pianoTotal`. */
  piano: number;
  pianoTotal: number;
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
  if (!('serviceWorker' in navigator) || typeof caches === 'undefined') return { supported: false, app: false, piano: 0, pianoTotal, kept };
  const names = await caches.keys();
  // Activo, no solo registrado: mientras descarga (unos 25 s la primera vez) todavía no abre sin internet
  const app = names.some((name) => name.startsWith('workbox-precache')) && Boolean((await navigator.serviceWorker.getRegistration())?.active);
  let piano = 0;
  if (names.includes(PIANO_CACHE)) {
    const cache = await caches.open(PIANO_CACHE);
    const saved = new Set((await cache.keys()).map((request) => request.url));
    piano = SAMPLE_URLS.filter((url) => saved.has(url)).length;
  }
  return { supported: true, app, piano, pianoTotal, kept };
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
