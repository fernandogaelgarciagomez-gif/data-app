import { useEffect, useRef, useState, type RefObject } from 'react';

/** Posición sin transformaciones: el teclado entra con una animación y getBoundingClientRect lo mediría a medio camino. */
function layoutLeft(element: HTMLElement): number {
  let left = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) left += node.offsetLeft + node.clientLeft;
  return left;
}

/** Dónde quedan las teclas respecto a lo que se dibuja encima: cada columna cae sobre su tecla aunque no midan lo mismo. */
export function useKeyboardFrame(keyboard: RefObject<HTMLElement | null>) {
  const host = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ left: 0, width: 0, height: 0 });
  useEffect(() => {
    const element = host.current;
    // El contenedor de las teclas: el marco del teclado es un poco más ancho que ellas
    const target = keyboard.current?.querySelector<HTMLElement>('[data-midi]')?.parentElement;
    if (!element || !target) return;
    const measure = () => setFrame({ left: layoutLeft(target) - layoutLeft(element), width: target.offsetWidth, height: element.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(target);
    return () => observer.disconnect();
  }, [keyboard]);
  return { host, frame };
}
