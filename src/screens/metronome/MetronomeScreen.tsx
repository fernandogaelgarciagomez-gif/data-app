import { Metronome } from '../../ui/Metronome';
import { Screen } from '../../ui/Screen';

/** Pestaña Metrónomo (docs/modulos/04-metronomo.md). */
export function MetronomeScreen() {
  return (
    <Screen
      label="Pulso"
      title="Metrónomo"
      description="Elige el sonido, el compás y los acentos. Puede subir el tempo solo, callar compases y avisarte cuando acabe tu tiempo de práctica."
    >
      <Metronome />
    </Screen>
  );
}
