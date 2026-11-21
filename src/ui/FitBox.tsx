import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Lo más que se achica el contenido para caber: más abajo, la letra quedaría demasiado pequeña. */
const MIN_ZOOM = 0.85;
/** Pasos de zoom: con pasos finos, el contenido se acomodaría distinto en cada medición y nunca se quedaría quieto. */
const STEP = 0.025;

/**
 * Hace que su contenido quepa en el espacio que le queda a la pantalla, sin scroll de página
 * (docs/15-diseno-visual.md, "Sin scroll"). Primero lo achica un poco, hasta MIN_ZOOM; si ni así cabe, se desplaza
 * por dentro de la caja, nunca la página.
 */
export function FitBox({ children, className = '', min = MIN_ZOOM }: { children: ReactNode; className?: string; min?: number }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    const fit = () =>
      setZoom((current) => {
        const available = box.clientHeight;
        // Alto sin zoom: el que tiene ahora entre el zoom que lleva
        const natural = content.getBoundingClientRect().height / current;
        if (available <= 0 || natural <= 0) return current;
        const wanted = Math.max(min, Math.min(1, Math.floor((available / natural) * (1 / STEP)) * STEP));
        // Para crecer pide un margen: al crecer se angosta y crece de alto, y sin margen brincaría entre dos tamaños
        if (wanted > current && available / natural < current + 2 * STEP) return current;
        return Math.abs(wanted - current) < STEP / 2 ? current : wanted;
      });
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [min]);

  return (
    <div ref={outer} data-fitbox className={`relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden ${className}`}>
      <div ref={inner} style={zoom < 1 ? { zoom } : undefined} data-zoom={zoom}>
        {children}
      </div>
    </div>
  );
}
