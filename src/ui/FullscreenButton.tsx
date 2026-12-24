import { useEffect, useState } from 'react';

/** Entra y sale de pantalla completa. En un iPhone no aparece: Safari no la ofrece para páginas. */
export function FullscreenButton() {
  const [on, setOn] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const update = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  if (!document.fullscreenEnabled) return null;
  const label = on ? 'Salir de pantalla completa' : 'Pantalla completa';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => void (on ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}
      className="flex size-9 shrink-0 items-center justify-center rounded-md border border-linea bg-superficie/60 text-texto-2 transition hover:border-primario hover:text-texto celular:size-10"
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={on ? 'M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4' : 'M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4'} />
      </svg>
    </button>
  );
}
