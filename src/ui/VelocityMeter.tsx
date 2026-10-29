const SEGMENTS = 16;

/** Barra segmentada, como batería, para la fuerza MIDI 0–127. Los segmentos van de morado a magenta. */
export function VelocityMeter({ velocity }: { velocity: number }) {
  const lit = Math.round((velocity / 127) * SEGMENTS);
  return (
    <div
      className="flex h-4 gap-[3px]"
      role="meter"
      aria-label="Fuerza"
      aria-valuemin={0}
      aria-valuemax={127}
      aria-valuenow={velocity}
    >
      {Array.from({ length: SEGMENTS }, (_, i) => {
        const on = i < lit;
        const mix = i / (SEGMENTS - 1);
        return (
          <span
            key={i}
            className="flex-1 -skew-x-12 rounded-[2px] transition-all duration-150"
            style={{
              transitionDelay: `${i * 12}ms`,
              background: on ? `color-mix(in oklab, var(--color-primario), var(--color-secundario) ${mix * 100}%)` : 'var(--color-linea)',
              boxShadow: on ? '0 0 8px rgb(180 108 255 / 0.6)' : 'none',
            }}
          />
        );
      })}
    </div>
  );
}
