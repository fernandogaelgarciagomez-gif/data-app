import type { MemoryPhase } from '../../practice/memoryFog';

/** De memoria: cuánto llevas, sin números. Un tramo por compás; en ámbar, donde te quedaste en blanco. */
export function MemoryBar({ measures, current, blanks, phase, pulse }: { measures: number[]; current: number; blanks: number[]; phase: MemoryPhase; pulse: boolean }) {
  const position = measures.indexOf(current);
  const text =
    phase === 'antes'
      ? pulse
        ? 'Mírala con calma: al empezar se nubla.'
        : 'Mírala con calma: al tocar la primera nota se nubla.'
      : phase === 'fin'
        ? 'Terminaste.'
        : pulse
          ? 'Escucha en tu cabeza lo que sigue y no te detengas.'
          : 'Sin prisa. Lo que tocas se va despejando.';
  return (
    <div className="absolute inset-x-0 top-0 z-[5] flex h-12 flex-col justify-center gap-1.5 border-b border-linea bg-superficie px-4 celular:px-2">
      <p className="truncate text-sm text-texto-2">
        <span className="etiqueta mr-2 celular:hidden">De memoria</span>
        {text}
      </p>
      <ol className="flex gap-0.5" aria-label="Avance">
        {measures.map((measure, i) => {
          const blank = blanks.includes(measure);
          const here = phase === 'tocando' && i === position;
          const passed = phase === 'fin' || (phase === 'tocando' && i < position);
          return (
            <li
              key={measure}
              aria-current={here ? 'step' : undefined}
              aria-label={`Compás ${measure}${blank ? ': necesitaste ayuda' : passed ? ': listo' : ''}`}
              className={`h-1.5 min-w-0 flex-1 rounded-full ${blank ? 'bg-tarde' : passed ? 'bg-ok' : here ? 'bg-acento' : 'bg-linea'}`}
            />
          );
        })}
      </ol>
    </div>
  );
}
