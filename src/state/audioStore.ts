import { create } from 'zustand';

export type PianoStatus =
  | 'locked' // el navegador no deja sonar nada hasta que el usuario toque o dé clic
  | 'loading' // descargando las muestras del piano (mientras tanto suena un sintetizador)
  | 'ready' // piano de muestras listo
  | 'synth'; // no se pudieron cargar las muestras: se usa el sintetizador

export const useAudioStore = create<{ piano: PianoStatus }>(() => ({ piano: 'locked' }));
