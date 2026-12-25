// Bit, el oso androide guía (docs/modulos/11-mascota-y-narracion.md). Boceto 2D: el diseño final está pendiente.
// `level` = unidades completadas; cada una agrega una mejora (docs/modulos/09-progreso.md).

import { useLayoutEffect, useRef, useState } from 'react';

/** El tamaño al que está dibujado, en px (size-72): para otros se escala completo. */
const DRAWN_PX = 288;

type Mood = 'normal' | 'sleep';

export function Bit({ level = 0, mood = 'normal', className = 'size-72 sm:size-80' }: { level?: number; mood?: Mood; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const fit = () => setScale(element.offsetWidth / DRAWN_PX);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const has = (unit: number) => level >= unit;
  const eyes = mood === 'sleep' ? 'h-0.5 w-6 bg-texto-2/60' : 'h-1.5 w-6 bg-acento shadow-[0_0_10px_var(--color-acento)]';
  return (
    <div ref={box} className={`relative mx-auto ${className}`} aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 flex size-72 items-center justify-center" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
      {/* Órbitas */}
      <div className="absolute inset-0 rounded-full border border-primario/30" style={{ animation: 'orbita 18s linear infinite' }}>
        <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-secundario shadow-[0_0_12px_var(--color-secundario)]" />
      </div>
      <div className="absolute inset-8 rounded-full border border-dashed border-acento/30" style={{ animation: 'orbita 12s linear infinite reverse' }}>
        <span className="absolute -bottom-1 left-1/3 size-2 rounded-full bg-acento shadow-[0_0_10px_var(--color-acento)]" />
      </div>
      <div className="absolute inset-16 rounded-full bg-primario/20 blur-2xl" />
      {/* 8 · Estela holográfica */}
      {has(8) && <div className="absolute inset-x-10 bottom-6 h-6 rounded-full bg-gradient-to-r from-transparent via-acento/40 to-transparent blur-md" />}

      <div className="relative animate-flotar">
        {/* 1 · Antena con luz */}
        <div className="absolute -top-9 left-1/2 h-8 w-0.5 -translate-x-1/2 bg-linea">
          <span
            className={`absolute -top-2 left-1/2 size-3 -translate-x-1/2 rounded-full ${
              has(1) ? 'bg-acento shadow-[0_0_12px_var(--color-acento)] animate-parpadeo' : 'bg-linea'
            }`}
          />
        </div>
        {/* Orejas con audífonos; 4 · audífonos con luz */}
        {[-1, 1].map((side) => (
          <span
            key={side}
            className={`absolute -top-3 size-12 rounded-full border-2 bg-superficie-2 ${side < 0 ? '-left-5' : '-right-5'} ${
              has(4) ? 'border-secundario shadow-[0_0_16px_var(--color-secundario)]' : 'border-primario/60'
            }`}
          />
        ))}
        <div
          className={`relative flex size-36 flex-col items-center justify-center rounded-[42%] border-2 border-primario/70 bg-gradient-to-b shadow-[0_0_40px_rgb(180_108_255/0.45)] ${
            has(6) ? 'from-[#3a2160] to-[#1c0f36]' : 'from-[#2a2140] to-[#120c22]'
          }`}
        >
          {/* Visor; 2 · expresiones nuevas (sonrisa) */}
          <div className="relative h-9 w-28 overflow-hidden rounded-full border border-acento/50 bg-fondo">
            <span className={`absolute left-5 top-1/2 -translate-y-1/2 rounded-full ${eyes}`} />
            <span className={`absolute right-5 top-1/2 -translate-y-1/2 rounded-full ${eyes}`} />
            {has(2) && mood !== 'sleep' && <span className="absolute bottom-1 left-1/2 h-1 w-6 -translate-x-1/2 rounded-b-full border-b-2 border-acento/80" />}
            <span
              className="absolute inset-y-0 w-6 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              style={{ animation: 'barrido-horizontal 2.6s ease-in-out infinite' }}
            />
          </div>
          {/* 5 · Insignia ♯ brillante */}
          <span
            className={`mt-3 font-datos text-lg ${has(5) ? 'text-secundario drop-shadow-[0_0_10px_var(--color-secundario)]' : 'text-texto-2/50'}`}
          >
            ♯
          </span>
          {/* 6 · Chaqueta: solapas */}
          {has(6) && (
            <>
              <span className="absolute -bottom-1 left-6 h-6 w-8 -skew-x-12 rounded-sm border-t-2 border-primario/80" />
              <span className="absolute -bottom-1 right-6 h-6 w-8 skew-x-12 rounded-sm border-t-2 border-primario/80" />
            </>
          )}
        </div>
        {/* 3 · Placas de color en los brazos */}
        {has(3) &&
          [-1, 1].map((side) => (
            <span
              key={side}
              className={`absolute top-20 h-10 w-3 rounded-full bg-gradient-to-b from-acento to-primario ${side < 0 ? '-left-6' : '-right-6'}`}
            />
          ))}
        {/* 7 · Botas con luces */}
        {has(7) && (
          <div className="absolute -bottom-6 left-1/2 flex -translate-x-1/2 gap-6">
            <span className="h-3 w-8 rounded-full bg-ok shadow-[0_0_10px_var(--color-ok)] animate-parpadeo" />
            <span className="h-3 w-8 rounded-full bg-ok shadow-[0_0_10px_var(--color-ok)] animate-parpadeo" />
          </div>
        )}
        {mood === 'sleep' && <span className="absolute -right-10 -top-8 font-datos text-sm text-texto-2">zzz</span>}
      </div>
      </div>
    </div>
  );
}
