/** La etiqueta del compás de entrada, en la partitura y en las notas que caen. */
export function KnownTag({ className }: { className: string }) {
  return <span className={`absolute whitespace-nowrap rounded bg-fondo/90 px-1.5 py-0.5 font-datos text-xs text-acento ${className}`}>Ya te lo sabes</span>;
}
