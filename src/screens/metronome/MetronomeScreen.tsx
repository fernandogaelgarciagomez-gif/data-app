import { Metronome } from '../../ui/Metronome';

/** Pestaña Metrónomo (docs/modulos/04-metronomo.md). */
export function MetronomeScreen() {
  return (
    <div className="space-y-6">
      <header>
        <p className="etiqueta mb-2">Pulso</p>
        <h1 className="texto-neon font-titulo text-4xl font-bold">Metrónomo</h1>
        <p className="mt-1 text-texto-2">Elige el sonido, el compás y los acentos. Puede subir el tempo solo, callar compases y avisarte cuando acabe tu tiempo de práctica.</p>
      </header>
      <Metronome />
    </div>
  );
}
