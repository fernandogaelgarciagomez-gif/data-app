// Que la pantalla no se apague mientras se practica: con las manos en el piano nadie toca el celular y el sistema la apagaría.
import { midiBus } from '../midi/bus';

/** Sin una nota, un toque ni una tecla en este tiempo, se deja apagar: así una práctica olvidada no se acaba la batería. */
export const IDLE_MS = 10 * 60_000;
const CHECK_MS = 30_000;

/** Mantiene la pantalla encendida hasta llamar a la función que devuelve. Si el navegador no puede, no hace nada. */
export function keepAwake(): () => void {
  if (!('wakeLock' in navigator)) return () => {};
  let lock: WakeLockSentinel | null = null;
  let asking = false;
  let stopped = false;
  let last = Date.now();

  const ask = async () => {
    if (asking || stopped || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
    asking = true;
    try {
      const granted = await navigator.wakeLock.request('screen');
      if (stopped) void granted.release();
      else lock = granted;
    } catch {
      // Con ahorro de batería el sistema puede negarlo: se vuelve a pedir con la siguiente nota
    } finally {
      asking = false;
    }
  };
  const touch = () => {
    last = Date.now();
    void ask();
  };
  // El navegador suelta el permiso al cambiar de pestaña
  const onVisible = () => {
    if (document.visibilityState === 'visible') touch();
  };
  const timer = window.setInterval(() => {
    if (Date.now() - last >= IDLE_MS && lock && !lock.released) void lock.release();
  }, CHECK_MS);
  const offNote = midiBus.on('noteOn', touch);
  window.addEventListener('pointerdown', touch);
  window.addEventListener('keydown', touch);
  document.addEventListener('visibilitychange', onVisible);
  void ask();

  return () => {
    stopped = true;
    window.clearInterval(timer);
    offNote();
    window.removeEventListener('pointerdown', touch);
    window.removeEventListener('keydown', touch);
    document.removeEventListener('visibilitychange', onVisible);
    if (lock && !lock.released) void lock.release();
  };
}
