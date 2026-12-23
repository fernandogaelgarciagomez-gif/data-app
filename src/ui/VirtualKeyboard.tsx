import { memo, useCallback, useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { MIDDLE_C, isBlackKey, noteName, type Naming } from '../music/notes';
import type { ActiveNote } from '../state/keysStore';

type VirtualKeyboardProps = {
  low: number;
  high: number;
  active: Record<number, ActiveNote>;
  /** Teclas que toca presionar a continuación (cursor de la partitura). */
  expected?: number[];
  /** Teclas tocadas por error (parpadean en rojo). */
  wrong?: number[];
  naming: Naming;
  showLabels: boolean;
  onPress: (midi: number, velocity: number, t: number) => void;
  onRelease: (midi: number, t: number) => void;
  /** Clase de altura; por defecto crece con el ancho de la pantalla. */
  heightClass?: string;
};

export type KeyLayout = { midi: number; black: boolean; left: number; width: number };

const BLACK_WIDTH = 0.62; // fracción del ancho de una tecla blanca

/** Posición y ancho de cada tecla, en porcentaje del ancho del teclado. */
export function layoutKeys(low: number, high: number): KeyLayout[] {
  const whiteCount = Array.from({ length: high - low + 1 }, (_, i) => low + i).filter((m) => !isBlackKey(m)).length;
  const whiteWidth = 100 / whiteCount;
  const keys: KeyLayout[] = [];
  let whiteIndex = 0;
  for (let midi = low; midi <= high; midi++) {
    if (isBlackKey(midi)) {
      const width = whiteWidth * BLACK_WIDTH;
      keys.push({ midi, black: true, left: whiteIndex * whiteWidth - width / 2, width });
    } else {
      keys.push({ midi, black: false, left: whiteIndex * whiteWidth, width: whiteWidth });
      whiteIndex++;
    }
  }
  return keys;
}

/** Más abajo en la tecla = más fuerte, como al tocar cerca del borde de un piano real. */
function velocityFromPointer(event: PointerEvent<HTMLDivElement>): number {
  const rect = event.currentTarget.getBoundingClientRect();
  const depth = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.6;
  return Math.round(Math.min(127, Math.max(30, 30 + depth * 90)));
}

type KeyHandler = (midi: number, event: PointerEvent<HTMLDivElement>) => void;

type KeyProps = {
  layout: KeyLayout;
  pressed: boolean;
  next: boolean;
  isWrong: boolean;
  label: string;
  labelSize: string;
  onDown: KeyHandler;
  onEnter: KeyHandler;
  onLeave: KeyHandler;
};

/** Una tecla. Con `memo`, al tocar solo se redibujan las que cambian y no las 61. */
const Key = memo(function Key({ layout: key, pressed, next, isWrong, label, labelSize, onDown, onEnter, onLeave }: KeyProps) {
  const base = key.black ? 'z-10 h-[62%] rounded-b-[4px] border border-black/70' : 'h-full rounded-b-[5px] border-r border-[#2d2150]/40';
  const color = isWrong
    ? 'translate-y-[2px] bg-error shadow-[0_0_20px_rgb(255_77_109/0.9)]'
    : pressed
      ? `translate-y-[2px] bg-gradient-to-b from-primario to-secundario ${key.black ? 'shadow-[0_0_18px_rgb(255_79_216/0.9)]' : 'shadow-[0_0_22px_rgb(180_108_255/0.85)]'}`
      : key.black
        ? 'bg-gradient-to-b from-[#2a1f45] to-tecla-negra hover:from-[#3a2b60]'
        : 'bg-gradient-to-b from-[#cfc6ea] to-tecla-blanca hover:to-white';
  return (
    <div
      data-midi={key.midi}
      data-pressed={pressed || undefined}
      data-expected={next || undefined}
      data-wrong={isWrong || undefined}
      aria-hidden="true"
      className={`absolute top-0 flex cursor-pointer flex-col items-center justify-end pb-1.5 transition-[transform,box-shadow,background-color] duration-75 ${base} ${color} ${next ? 'z-20 ring-2 ring-inset ring-acento shadow-[0_0_16px_rgb(66_232_255/0.7)]' : ''}`}
      style={{ left: `${key.left}%`, width: `${key.width}%` }}
      onPointerDown={(event) => onDown(key.midi, event)}
      onPointerEnter={(event) => onEnter(key.midi, event)}
      onPointerLeave={(event) => onLeave(key.midi, event)}
    >
      {key.midi === MIDDLE_C && <span className="mb-1 size-1.5 rounded-full bg-secundario shadow-[0_0_8px_var(--color-secundario)]" />}
      {label && !key.black && (
        <span className={`font-datos ${labelSize} leading-none ${pressed ? 'font-bold text-fondo' : key.midi % 12 === 0 ? 'text-[#4a3d6e]' : 'text-[#7d72a0]'}`}>{label}</span>
      )}
    </div>
  );
});

export function VirtualKeyboard({
  low,
  high,
  active,
  expected = [],
  wrong = [],
  naming,
  showLabels,
  onPress,
  onRelease,
  heightClass = 'h-[clamp(120px,16vw,210px)]',
}: VirtualKeyboardProps) {
  const keys = useMemo(() => layoutKeys(low, high), [low, high]);
  // En un celular se ven pocas teclas, más anchas, y el nombre puede ser más grande
  const labelSize = high - low < 48 ? 'text-xs' : 'text-[clamp(7px,0.75vw,11px)]';
  // Qué tecla tiene presionada cada puntero (ratón o dedo); null = arrastrando fuera de una tecla.
  const pointers = useRef(new Map<number, number | null>());

  useEffect(() => {
    const releaseAll = (event: globalThis.PointerEvent) => {
      const midi = pointers.current.get(event.pointerId);
      if (midi != null) onRelease(midi, event.timeStamp);
      pointers.current.delete(event.pointerId);
    };
    window.addEventListener('pointerup', releaseAll);
    window.addEventListener('pointercancel', releaseAll);
    return () => {
      window.removeEventListener('pointerup', releaseAll);
      window.removeEventListener('pointercancel', releaseAll);
    };
  }, [onRelease]);

  const onDown = useCallback<KeyHandler>(
    (midi, event) => {
      event.preventDefault();
      // En pantallas táctiles el puntero queda "capturado" por la primera tecla; se libera para poder deslizar.
      const target = event.currentTarget;
      if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
      pointers.current.set(event.pointerId, midi);
      onPress(midi, velocityFromPointer(event), event.timeStamp);
    },
    [onPress],
  );
  const onEnter = useCallback<KeyHandler>(
    (midi, event) => {
      if (!pointers.current.has(event.pointerId) || (event.buttons & 1) === 0) return;
      pointers.current.set(event.pointerId, midi);
      onPress(midi, velocityFromPointer(event), event.timeStamp);
    },
    [onPress],
  );
  const onLeave = useCallback<KeyHandler>(
    (midi, event) => {
      if (pointers.current.get(event.pointerId) !== midi) return;
      pointers.current.set(event.pointerId, null);
      onRelease(midi, event.timeStamp);
    },
    [onRelease],
  );

  return (
    <div
      className={`relative ${heightClass} w-full touch-none select-none rounded-b-lg border border-t-0 border-linea bg-superficie-2/90 p-1 shadow-[0_20px_60px_-20px_rgb(180_108_255/0.5)]`}
      role="group"
      aria-label="Teclado virtual"
    >
      {/* Línea de luz sobre las teclas */}
      <div className="absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-primario to-transparent shadow-[0_0_12px_var(--color-primario)]" />
      <div className="relative h-full w-full">
        {keys.map((key) => {
          const pressed = key.midi in active;
          const isC = key.midi % 12 === 0;
          return (
            <Key
              key={key.midi}
              layout={key}
              pressed={pressed}
              next={!pressed && expected.includes(key.midi)}
              isWrong={wrong.includes(key.midi)}
              label={showLabels || isC ? noteName(key.midi, naming, isC) : ''}
              labelSize={labelSize}
              onDown={onDown}
              onEnter={onEnter}
              onLeave={onLeave}
            />
          );
        })}
      </div>
    </div>
  );
}
