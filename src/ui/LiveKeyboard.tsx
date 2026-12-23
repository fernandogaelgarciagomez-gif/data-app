import { useCallback, useEffect, useState } from 'react';
import { emitNote, midiBus } from '../midi/bus';
import { noteName } from '../music/notes';
import { useKeysStore } from '../state/keysStore';
import { useSettingsStore } from '../state/settingsStore';
import { contains, defaultStart, octaveStart, rangeAround, rangeFrom, wholeKeyboard, type KeyRange } from './keyboardRange';
import { NoteBeams } from './NoteBeams';
import { usePhoneWidth } from './usePhone';
import { VirtualKeyboard } from './VirtualKeyboard';

const NONE: number[] = [];

type LiveKeyboardProps = {
  expected?: number[];
  wrong?: number[];
  compact?: boolean;
  beams?: boolean;
  /** Las teclas que se dibujan, si las decide la pantalla (en la práctica, las de la canción). */
  range?: KeyRange;
};

/**
 * Teclado virtual conectado al bus, con el escenario de haces de luz encima.
 * `compact` lo ajusta al alto de la pantalla, para que quepa debajo de una partitura.
 * Sin `beams`, la cascada llega directo a las teclas.
 * En un celular se ve solo un tramo, que se recorre con sus botones o solo, si hay que tocar algo que no está a la vista.
 */
export function LiveKeyboard({ expected = NONE, wrong, compact = false, beams = true, range }: LiveKeyboardProps) {
  const active = useKeysStore((state) => state.active);
  const naming = useSettingsStore((state) => state.naming);
  const size = useSettingsStore((state) => state.keyboardSize);
  const showLabels = useSettingsStore((state) => state.showKeyLabels);
  const width = usePhoneWidth();
  const [chosen, setChosen] = useState<number | null>(null);

  const whole = range ?? wholeKeyboard(size, width);
  const start = chosen ?? defaultStart(width ?? 0);
  let shown = whole ?? rangeFrom(size, width ?? 0, start);
  // Lo que hay que tocar siempre está a la vista
  let follow: number | null = null;
  if (!whole && !contains(shown, expected)) {
    follow = octaveStart(Math.min(...expected));
    shown = rangeFrom(size, width ?? 0, follow);
    if (!contains(shown, expected)) {
      follow = null;
      shown = rangeAround(size, width ?? 0, expected);
    }
  }
  useEffect(() => {
    if (follow !== null) setChosen(follow);
  }, [follow]);

  // Con un piano conectado, el tramo sigue a la mano
  const { low, high } = shown;
  const partial = !whole;
  useEffect(() => {
    if (!partial) return;
    return midiBus.on('noteOn', (event) => {
      if (event.source !== 'mouse' && !contains({ low, high }, [event.midi])) setChosen(octaveStart(event.midi));
    });
  }, [partial, low, high]);

  const onPress = useCallback((midi: number, velocity: number, t: number) => {
    emitNote({ type: 'on', midi, velocity, t, source: 'mouse' });
  }, []);
  const onRelease = useCallback((midi: number, t: number) => {
    emitNote({ type: 'off', midi, velocity: 0, t, source: 'mouse' });
  }, []);

  const shift = 'flex h-10 acostado:h-8 items-center rounded-md border border-linea bg-superficie px-3 text-sm disabled:opacity-40';

  return (
    <div className="animate-entrar" style={{ animationDelay: '250ms' }}>
      {partial ? (
        <div className="mb-1 flex items-center justify-between gap-2">
          <button type="button" className={shift} onClick={() => setChosen(octaveStart(low - 1))} disabled={!contains(wholeKeyboard(size, null)!, [low - 1])}>
            ◀ Graves
          </button>
          <span className="font-datos text-sm text-texto-2">
            {noteName(low, naming)} – {noteName(high, naming)}
          </span>
          <button type="button" className={shift} onClick={() => setChosen(octaveStart(low) + 12)} disabled={!contains(wholeKeyboard(size, null)!, [high + 1])}>
            Agudas ▶
          </button>
        </div>
      ) : (
        beams && width === null && <NoteBeams low={low} high={high} active={active} heightClass={compact ? 'h-[clamp(28px,6vh,72px)]' : undefined} />
      )}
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
