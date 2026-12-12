import { useEffect, useRef } from 'react';
import { midiBus } from '../midi/bus';
import { KEYBOARD_RANGES } from '../music/notes';
import { useSettingsStore } from '../state/settingsStore';

type PianoControl = {
  /** La tecla más aguda del teclado. */
  onHighest?: () => void;
  /** La tecla más grave. */
  onLowest?: () => void;
};

/**
 * Manejar la app sin soltar el piano: las teclas de los extremos hacen de botones. Solo se activa cuando no hay nada
 * que tocar, para que nunca se confundan con una nota de la música.
 */
export function usePianoControl(active: boolean, control: PianoControl): void {
  const latest = useRef(control);
  latest.current = control;
  useEffect(() => {
    if (!active) return;
    return midiBus.on('noteOn', ({ midi }) => {
      const { low, high } = KEYBOARD_RANGES[useSettingsStore.getState().keyboardSize];
      if (midi === high) latest.current.onHighest?.();
      else if (midi === low) latest.current.onLowest?.();
    });
  }, [active]);
}
