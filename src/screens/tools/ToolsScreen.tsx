import { Card } from '../../ui/Card';
import { Metronome } from '../../ui/Metronome';

export function ToolsScreen() {
  return (
    <div className="space-y-6">
      <header>
        <p className="etiqueta mb-2">Utilidades</p>
        <h1 className="texto-neon font-titulo text-4xl font-bold">Herramientas</h1>
        <p className="mt-1 text-texto-2">El detector de acordes, el entrenador de oído y el de lectura llegan en la semana 7.</p>
      </header>

      <Card title="Metrónomo" className="max-w-3xl">
        <Metronome />
      </Card>
    </div>
  );
}
