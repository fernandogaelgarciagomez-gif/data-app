// App instalable y sin internet (docs/03-arquitectura.md). El service worker lo genera vite-plugin-pwa al compilar;
// en `pnpm dev` no hay service worker.
import { registerSW } from 'virtual:pwa-register';
import { create } from 'zustand';
import { pushToast } from '../progress/progress';

type PwaState = {
  /** Hay una versión nueva descargada esperando: se aplica cuando el alumno lo pide, no a media lección. */
  needRefresh: boolean;
  update: () => void;
};

export const usePwaStore = create<PwaState>(() => ({ needRefresh: false, update: () => {} }));

export function startPwa(): void {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  const updateSW = registerSW({
    onNeedRefresh: () => usePwaStore.setState({ needRefresh: true, update: () => void updateSW(true) }),
    onOfflineReady: () => pushToast('Listo: Data Piano ya funciona sin internet.'),
  });
}
