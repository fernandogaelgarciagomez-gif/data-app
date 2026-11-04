import { useCallback } from 'react';
import { emitNote } from '../midi/bus';
import { KEYBOARD_RANGES } from '../music/notes';
import { useKeysStore } from '../state/keysStore';
import { useSettingsStore } from '../state/settingsStore';
import { NoteBeams } from './NoteBeams';
import { VirtualKeyboard } from './VirtualKeyboard';

/**
 * Teclado virtual conectado al bus, con el escenario de haces de luz encima.
 * `compact` lo ajusta al alto de la pantalla, para que quepa debajo de una partitura.
 * Sin `beams`, la cascada llega directo a las teclas.
 */
export function LiveKeyboard({ expected, wrong, compact = false, beams = true }: { expected?: number[]; wrong?: number[]; compact?: boolean; beams?: boolean }) {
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
    <div className="animate-entrar" style={{ animationDelay: '250ms' }}>
      {beams && <NoteBeams low={low} high={high} active={active} heightClass={compact ? 'h-[clamp(28px,6vh,72px)]' : undefined} />}
      <VirtualKeyboard
        heightClass={compact ? 'h-[clamp(90px,19vh,170px)]' : undefined}
        low={low}
        high={high}
        active={active}
        expected={expected}
        wrong={wrong}
        naming={naming}
        showLabels={showLabels}
        onPress={onPress}
        onRelease={onRelease}
      />
    </div>
  );
}
