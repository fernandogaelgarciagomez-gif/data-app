import { emitNote } from './bus';
import { releaseSource, useKeysStore } from '../state/keysStore';

// Tocar sin teclado físico: fila A S D F G H J K = Do a Do, W E T Y U = teclas negras,
// Z / X = bajar / subir una octava. Se usa event.code, que no cambia con la distribución del teclado.
const CODE_TO_SEMITONE: Record<string, number> = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6,
  KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12,
};

export const PC_VELOCITY = 90;
export const MIN_PC_OCTAVE = 1;
export const MAX_PC_OCTAVE = 7;

export function pcKeyToMidi(code: string, octave: number): number | null {
  const semitone = CODE_TO_SEMITONE[code];
  return semitone === undefined ? null : (octave + 1) * 12 + semitone;
}

export function shiftOctave(octave: number, delta: number): number {
  return Math.min(MAX_PC_OCTAVE, Math.max(MIN_PC_OCTAVE, octave + delta));
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Escucha el teclado de la computadora y manda las notas al bus. Devuelve la función para dejar de escuchar. */
export function startPcKeyboard(): () => void {
  // Recuerda qué nota disparó cada tecla, para soltar la correcta aunque cambie la octava a medio camino.
  const pressed = new Map<string, number>();

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;

    if (event.code === 'KeyZ' || event.code === 'KeyX') {
      const delta = event.code === 'KeyZ' ? -1 : 1;
      useKeysStore.setState((state) => ({ pcOctave: shiftOctave(state.pcOctave, delta) }));
      return;
    }

    const midi = pcKeyToMidi(event.code, useKeysStore.getState().pcOctave);
    if (midi === null || pressed.has(event.code)) return;
    event.preventDefault();
    pressed.set(event.code, midi);
    emitNote({ type: 'on', midi, velocity: PC_VELOCITY, t: event.timeStamp, source: 'pc-keyboard' });
  };

  const onKeyUp = (event: KeyboardEvent) => {
    const midi = pressed.get(event.code);
    if (midi === undefined) return;
    pressed.delete(event.code);
    emitNote({ type: 'off', midi, velocity: 0, t: event.timeStamp, source: 'pc-keyboard' });
  };

  const releaseAll = () => {
    pressed.clear();
    releaseSource('pc-keyboard');
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAll);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', releaseAll);
    releaseAll();
  };
}
