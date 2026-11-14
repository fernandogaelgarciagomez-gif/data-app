import { loadUnits } from '../lessons/content';
import { midiBus } from '../midi/bus';
import { keepProgress } from '../pwa/offline';
import { flushActivity, initProgress, setUnits, trackNote } from './progress';

/** Arranca el progreso al abrir la app: perfiles, unidades, minutos de práctica. Devuelve la limpieza. */
export function startProgress(): () => void {
  loadUnits().then(setUnits, () => setUnits([]));
  void initProgress().catch((error: unknown) => console.error('No se pudo abrir el progreso', error));

  void keepProgress();

  const offNote = midiBus.on('noteOn', (event) => trackNote(event.t));
  const onHide = () => {
    if (document.visibilityState === 'hidden') flushActivity();
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flushActivity);
  return () => {
    offNote();
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', flushActivity);
    flushActivity();
  };
}
