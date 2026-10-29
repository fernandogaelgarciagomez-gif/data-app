/** Luces del pulso: una por tiempo del compás; el tiempo 1 es más grande. `click` es el pulso que suena (o null). */
export function BeatLights({ perBar, click, countIn = false }: { perBar: number; click: number | null; countIn?: boolean }) {
  const current = click === null ? -1 : click % perBar;
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      {Array.from({ length: perBar }, (_, i) => (
        <span
          key={i}
          className={`rounded-full border transition-[transform,background-color,box-shadow] duration-100 ${i === 0 ? 'size-4' : 'size-3'} ${
            i === current
              ? `scale-125 ${countIn ? 'border-tarde bg-tarde shadow-[0_0_14px_var(--color-tarde)]' : 'border-acento bg-acento shadow-[0_0_14px_var(--color-acento)]'}`
              : 'border-linea bg-fondo/40'
          }`}
        />
      ))}
    </div>
  );
}
