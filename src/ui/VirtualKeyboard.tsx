import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { MIDDLE_C, isBlackKey, noteName, type Naming } from '../music/notes';
import type { ActiveNote } from '../state/keysStore';

type VirtualKeyboardProps = {
  low: number;
  high: number;
  active: Record<number, ActiveNote>;
  naming: Naming;
  showLabels: boolean;
  onPress: (midi: number, velocity: number, t: number) => void;
  onRelease: (midi: number, t: number) => void;
};

type KeyLayout = { midi: number; black: boolean; left: number; width: number };

const BLACK_WIDTH = 0.62; // fracción del ancho de una tecla blanca

function layoutKeys(low: number, high: number): KeyLayout[] {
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

export function VirtualKeyboard({ low, high, active, naming, showLabels, onPress, onRelease }: VirtualKeyboardProps) {
  const keys = useMemo(() => layoutKeys(low, high), [low, high]);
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

  const handlers = (midi: number) => ({
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      // En pantallas táctiles el puntero queda "capturado" por la primera tecla; se libera para poder deslizar.
      const target = event.currentTarget;
      if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
      pointers.current.set(event.pointerId, midi);
      onPress(midi, velocityFromPointer(event), event.timeStamp);
    },
    onPointerEnter: (event: PointerEvent<HTMLDivElement>) => {
      if (!pointers.current.has(event.pointerId) || (event.buttons & 1) === 0) return;
      pointers.current.set(event.pointerId, midi);
      onPress(midi, velocityFromPointer(event), event.timeStamp);
    },
    onPointerLeave: (event: PointerEvent<HTMLDivElement>) => {
      if (pointers.current.get(event.pointerId) !== midi) return;
      pointers.current.set(event.pointerId, null);
      onRelease(midi, event.timeStamp);
    },
  });

  return (
    <div
      className="relative h-[clamp(120px,16vw,210px)] w-full touch-none select-none rounded-md border border-linea bg-superficie-2 p-1"
      role="group"
      aria-label="Teclado virtual"
    >
      <div className="relative h-full w-full">
        {keys.map((key) => {
          const pressed = key.midi in active;
          const isC = key.midi % 12 === 0;
          const label = showLabels || isC ? noteName(key.midi, naming, isC) : '';
          const base = key.black
            ? 'z-10 h-[62%] rounded-b-[3px] border border-black/60'
            : 'h-full rounded-b-[4px] border-r border-black/25';
          const color = pressed
            ? 'bg-primario shadow-[0_0_16px_rgb(51_230_255/0.7)]'
            : key.black
              ? 'bg-tecla-negra hover:bg-[#28313d]'
              : 'bg-tecla-blanca hover:bg-white';
          return (
            <div
              key={key.midi}
              data-midi={key.midi}
              data-pressed={pressed || undefined}
              aria-hidden="true"
              className={`absolute top-0 flex cursor-pointer flex-col items-center justify-end pb-1.5 transition-colors duration-75 ${base} ${color}`}
              style={{ left: `${key.left}%`, width: `${key.width}%` }}
              {...handlers(key.midi)}
            >
              {key.midi === MIDDLE_C && <span className="mb-1 size-1.5 rounded-full bg-primario ring-2 ring-fondo/40" />}
              {label && !key.black && (
                <span
                  className={`font-datos text-[clamp(7px,0.75vw,11px)] leading-none ${pressed ? 'text-fondo' : isC ? 'text-[#3a4656]' : 'text-[#6b7888]'}`}
                >
                  {label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
