import { useCallback } from 'react';
import { emitNote } from '../midi/bus';
import { KEYBOARD_RANGES } from '../music/notes';
import { useKeysStore } from '../state/keysStore';
import { useSettingsStore } from '../state/settingsStore';
import { VirtualKeyboard } from './VirtualKeyboard';

/** Teclado virtual conectado al bus: muestra lo que llega de cualquier fuente y manda los clics como notas. */
export function LiveKeyboard() {
  const active = useKeysStore((state) => state.active);
  const naming = useSettingsStore((state) => state.naming);
  const size = useSettingsStore((state) => state.keyboardSize);
  const showLabels = useSettingsStore((state) => state.showKeyLabels);
  const { low, high } = KEYBOARD_RANGES[size];

  const onPress = useCallback((midi: number, velocity: number, t: number) => {
    emitNote({ type: 'on', midi, velocity, t, source: 'mouse' });
  }, []);
  const onRelease = useCallback((midi: number, t: number) => {
    emitNote({ type: 'off', midi, velocity: 0, t, source: 'mouse' });
  }, []);

  return (
    <VirtualKeyboard
      low={low}
      high={high}
      active={active}
      naming={naming}
      showLabels={showLabels}
      onPress={onPress}
      onRelease={onRelease}
    />
  );
}
