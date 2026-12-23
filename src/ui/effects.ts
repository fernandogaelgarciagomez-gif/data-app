// Efectos visuales según lo que aguante el equipo (Ajustes → Pantalla → Efectos). En automático se miden los cuadros por
// segundo: así cuenta igual un celular modesto que una laptop con el ahorro de batería, sin adivinar por el modelo.
import { create } from 'zustand';
import { midiBus } from '../midi/bus';
import { useSettingsStore } from '../state/settingsStore';

/** Arriba de esto (menos de 40 cuadros por segundo) ya se nota que la app se traba. */
const SLOW_FRAME_MS = 25;
const FIRST_CHECK_MS = 4000;
const CHECK_EVERY_MS = 8000;
const SAMPLE_MS = 1200;
const MIN_FRAMES = 8;
/** Muestras lentas seguidas para bajar los efectos: una sola puede ser una partitura que se está dibujando. */
const SLOW_SAMPLES = 2;

/** Lo detectado en esta visita; no se guarda, para que al recargar con la laptop conectada regresen los efectos. */
export const useSlowStore = create<{ slow: boolean }>(() => ({ slow: false }));

/** Si estos cuadros (en ms cada uno) son de un equipo que va lento. Usa la mediana: un solo cuadro largo no cuenta. */
export function isSlow(frames: number[]): boolean {
  if (frames.length < MIN_FRAMES) return false;
  const sorted = [...frames].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] > SLOW_FRAME_MS;
}

export function useLightEffects(): boolean {
  const effects = useSettingsStore((state) => state.effects);
  const slow = useSlowStore((state) => state.slow);
  return effects === 'light' || (effects === 'auto' && slow);
}

/** Mide un momento cada tanto y avisa cuando el equipo va lento. Devuelve cómo detenerlo. */
export function watchSpeed(onSlow: () => void): () => void {
  let timer = 0;
  let frame = 0;
  let slowSamples = 0;

  const sample = () => {
    const frames: number[] = [];
    let first = 0;
    let previous = 0;
    const tick = (now: number) => {
      if (previous) frames.push(now - previous);
      else first = now;
      previous = now;
      if (now - first < SAMPLE_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }
      // Con la pestaña escondida el navegador frena los cuadros: esa muestra no dice nada
      if (!document.hidden) slowSamples = isSlow(frames) ? slowSamples + 1 : 0;
      if (slowSamples >= SLOW_SAMPLES) onSlow();
      else timer = window.setTimeout(sample, CHECK_EVERY_MS);
    };
    frame = requestAnimationFrame(tick);
  };

  timer = window.setTimeout(sample, FIRST_CHECK_MS);
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}

/** Cuánto sigue quieto el fondo después de la última nota: así no arranca y para entre una nota y otra. */
export const QUIET_MS = 2500;

/** Mientras se toca, el fondo se queda quieto (`html[data-tocando]`) y el equipo atiende primero las notas. */
export function pauseWhilePlaying(): () => void {
  const root = document.documentElement;
  let timer = 0;
  const resume = () => delete root.dataset.tocando;
  const off = midiBus.on('noteOn', () => {
    window.clearTimeout(timer);
    if (!('tocando' in root.dataset)) root.dataset.tocando = '';
    timer = window.setTimeout(resume, QUIET_MS);
  });
  return () => {
    off();
    window.clearTimeout(timer);
    resume();
  };
}
