import type { CSSProperties } from 'react';

/** La etiqueta del compás de entrada, en la partitura y en las notas que caen. */
export function KnownTag({ className }: { className: string }) {
  return <span className={`absolute whitespace-nowrap rounded bg-fondo/90 px-1.5 py-0.5 font-datos text-xs text-acento ${className}`}>Ya te lo sabes</span>;
}

/** De memoria: señala la primera nota antes de que se nuble lo demás. */
export function StartTag({ className, style }: { className: string; style?: CSSProperties }) {
  return (
    <span className={`pointer-events-none absolute whitespace-nowrap rounded bg-acento px-2 py-0.5 text-sm font-bold text-fondo shadow-[0_0_14px_var(--color-acento)] ${className}`} style={style}>
      Empiezas aquí
    </span>
  );
}
