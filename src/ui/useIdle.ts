import { useEffect, useRef, useState } from 'react';
import { midiBus } from '../midi/bus';

const WARNING_S = 10;

/**
 * Llama a `onIdle` si nadie toca el piano, el ratón ni el teclado durante `seconds`. Devuelve los segundos que faltan
 * cuando quedan 10 o menos, para avisarlo en pantalla, y null mientras no haga falta. `stage` es lo que se está viendo
 * (null: no contar); cuando cambia, la cuenta empieza de cero para que dé tiempo de verlo.
 */
export function useIdle(stage: string | null, seconds: number, onIdle: () => void): number | null {
  const [left, setLeft] = useState<number | null>(null);
  const latest = useRef(onIdle);
  latest.current = onIdle;

  useEffect(() => {
    setLeft(null);
    if (stage === null) return;
    let last = performance.now();
    const touch = () => {
      last = performance.now();
      setLeft(null);
    };
    const timer = window.setInterval(() => {
      const remaining = Math.ceil(seconds - (performance.now() - last) / 1000);
      if (remaining <= 0) {
        window.clearInterval(timer);
        latest.current();
      } else setLeft(remaining <= WARNING_S ? remaining : null);
    }, 500);
    const offNote = midiBus.on('noteOn', touch);
    const events = ['pointerdown', 'pointermove', 'keydown'] as const;
    for (const name of events) window.addEventListener(name, touch);
    return () => {
      window.clearInterval(timer);
      offNote();
      for (const name of events) window.removeEventListener(name, touch);
    };
  }, [stage, seconds]);

  return left;
}
