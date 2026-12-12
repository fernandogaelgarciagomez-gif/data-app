// Avance automático de las lecciones (docs/modulos/05-lecciones.md, "Sin soltar el piano").
import { useEffect, useRef, useState } from 'react';
import { midiBus } from '../midi/bus';
import { KEYBOARD_RANGES } from '../music/notes';
import { useSettingsStore } from '../state/settingsStore';

export type Countdown = {
  /** Segundos que faltan para avanzar; null si no hay cuenta. */
  left: number | null;
  cancel: () => void;
};

/**
 * Cuenta atrás cada vez que `solved` sube (0 = nada que contar) y luego llama a `onAdvance`.
 * Tocar el piano la vuelve a empezar, para no cortar a quien sigue tocando. La tecla más grave (repetir), el ratón y el
 * teclado de la computadora la cancelan: quien los usa quiere quedarse. Con `always` nada la cancela ni la reinicia: en el
 * modo exposición la visita toca con lo que tenga a la mano y siempre debe llegar al paso que sigue.
 */
export function useAutoAdvance(solved: number, seconds: number, onAdvance: () => void, always = false): Countdown {
  const [left, setLeft] = useState<number | null>(null);
  const latest = useRef(onAdvance);
  latest.current = onAdvance;
  const stop = useRef<() => void>(() => {});

  useEffect(() => {
    if (solved === 0) return;
    let deadline = performance.now() + seconds * 1000;
    setLeft(seconds);
    const timer = window.setInterval(() => {
      const remaining = deadline - performance.now();
      if (remaining > 0) return setLeft(Math.ceil(remaining / 1000));
      end();
      latest.current();
    }, 100);
    const offNote = always ? () => {} : midiBus.on('noteOn', ({ midi }) => {
      const { low, high } = KEYBOARD_RANGES[useSettingsStore.getState().keyboardSize];
      if (midi === low) end();
      else if (midi !== high) deadline = performance.now() + seconds * 1000;
    });
    const end = () => {
      window.clearInterval(timer);
      offNote();
      window.removeEventListener('pointerdown', end);
      window.removeEventListener('keydown', end);
      setLeft(null);
    };
    if (!always) {
      window.addEventListener('pointerdown', end);
      window.addEventListener('keydown', end);
    }
    stop.current = end;
    return end;
  }, [solved, seconds, always]);

  return { left, cancel: () => stop.current() };
}

/** Al centro del pie de la lección: la cuenta atrás con su botón para quedarse, o qué hace cada tecla. */
export function AdvanceNotice({ countdown, help, action = 'Sigue', always = false }: { countdown: Countdown; help: string; action?: string; always?: boolean }) {
  if (countdown.left === null) return <p className="min-w-0 flex-1 text-center text-sm text-texto-2 max-md:hidden">{help}</p>;
  return (
    <p className="flex min-w-0 flex-1 items-center justify-center gap-3 text-sm">
      <span className="font-datos text-acento">{action} en {countdown.left}…</span>
      {!always && (
        <button type="button" onClick={countdown.cancel} className="text-texto-2 underline-offset-2 hover:text-texto hover:underline">
          Quedarme aquí
        </button>
      )}
    </p>
  );
}
