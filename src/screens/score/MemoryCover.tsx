/** Tapa la partitura al tocar de memoria: solo dice en qué compás vas y dónde te quedaste en blanco. `known`: el compás de entrada. */
export function MemoryCover({ measures, current, blanks, done, pulse, known }: { measures: number[]; current: number; blanks: number[]; done: boolean; pulse: boolean; known?: number }) {
  const position = measures.indexOf(current);
  return (
    <div className="absolute inset-0 flex animate-entrar flex-col items-center overflow-y-auto p-6 text-center">
      <div className="my-auto flex flex-col items-center gap-5">
        <p className="etiqueta">De memoria</p>
        <p className="texto-neon font-titulo text-4xl font-bold">Compás {current}</p>
        {known !== undefined && <p className={`-mt-3 text-sm ${!done && current === known ? 'text-acento' : 'invisible'}`}>Ya te lo sabes: no se califica</p>}
        <ol className="flex max-w-2xl flex-wrap justify-center gap-1.5" aria-label="Compases">
          {measures.map((measure, i) => {
            const here = !done && i === position;
            const blank = blanks.includes(measure);
            const passed = done || i < position;
            const style = blank ? 'border-tarde/70 bg-tarde/15 text-tarde' : passed ? 'border-ok/60 bg-ok/15 text-ok' : 'border-linea text-texto-2';
            return (
              <li
                key={measure}
                aria-current={here ? 'step' : undefined}
                title={blank ? `Compás ${measure}: necesitaste ayuda` : `Compás ${measure}`}
                className={`flex size-10 items-center justify-center rounded border font-datos text-sm ${style} ${here ? 'ring-2 ring-acento' : ''} ${measure === known ? 'border-dashed opacity-60' : ''}`}
              >
                {measure}
              </li>
            );
          })}
        </ol>
        <p className="max-w-md text-texto-2">
          {pulse ? 'Escucha en tu cabeza lo que sigue y no te detengas.' : 'Sin prisa: antes de tocar, piensa a dónde va cada mano. Si te quedas en blanco, la app te da la nota.'}
        </p>
      </div>
    </div>
  );
}
