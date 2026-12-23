import { useSyncExternalStore } from 'react';

/** Celular, parado o acostado. La misma condición que la variante `celular:` de index.css. */
const PHONE = '(max-width: 767px), (max-height: 500px)';

const matches = (query: string) => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(subscribe, () => matches(query));
}

/** El ancho de la ventana si es un celular; null en una tableta o una computadora. */
export function usePhoneWidth(): number | null {
  return useSyncExternalStore(subscribe, () => (matches(PHONE) ? window.innerWidth : null));
}
