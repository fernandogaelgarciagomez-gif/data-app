const SEGMENTS = 16;

/** Barra segmentada, como batería, para la fuerza MIDI 0–127. */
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
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span key={i} className={`flex-1 rounded-[2px] ${i < lit ? 'bg-primario' : 'bg-linea'}`} />
      ))}
    </div>
  );
}
