import { Suspense, lazy } from 'react';
import { useSearchParams } from 'react-router';
import { Card } from '../../ui/Card';
import { Metronome } from '../../ui/Metronome';
import { Tabs } from '../../ui/Tabs';

// VexFlow y TensorFlow.js pesan: cada herramienta se descarga al abrir su pestaña.
const ChordTool = lazy(() => import('./ChordTool').then((m) => ({ default: m.ChordTool })));
const EarTool = lazy(() => import('./EarTool').then((m) => ({ default: m.EarTool })));
const ReadingTool = lazy(() => import('./ReadingTool').then((m) => ({ default: m.ReadingTool })));
const Mp3Tool = lazy(() => import('./Mp3Tool').then((m) => ({ default: m.Mp3Tool })));

const VIEWS = ['metronomo', 'acordes', 'oido', 'lectura', 'mp3'] as const;
type View = (typeof VIEWS)[number];

export function ToolsScreen() {
  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.includes(params.get('vista') as View) ? (params.get('vista') as View) : 'metronomo';

  return (
    <div className="space-y-6">
      <header>
        <p className="etiqueta mb-2">Utilidades</p>
        <h1 className="texto-neon font-titulo text-4xl font-bold">Herramientas</h1>
        <p className="mt-1 text-texto-2">Metrónomo, detector de acordes, entrenamiento de oído, lectura a primera vista y MP3 a piano.</p>
      </header>

      <Tabs
        label="Herramientas"
        selected={view}
        onSelect={(next) => setParams(next === 'metronomo' ? {} : { vista: next }, { replace: true })}
        tabs={[
          { id: 'metronomo', label: 'Metrónomo' },
          { id: 'acordes', label: 'Acordes' },
          { id: 'oido', label: 'Oído' },
          { id: 'lectura', label: 'Lectura' },
          { id: 'mp3', label: 'MP3 a piano' },
        ]}
      >
        <div className="pt-5">
          <Suspense fallback={<p className="font-datos text-sm text-texto-2">Cargando…</p>}>
            {view === 'metronomo' && (
              <Card title="Metrónomo" className="max-w-3xl">
                <Metronome />
              </Card>
            )}
            {view === 'acordes' && <ChordTool />}
            {view === 'oido' && <EarTool />}
            {view === 'lectura' && <ReadingTool />}
            {view === 'mp3' && <Mp3Tool />}
          </Suspense>
        </div>
      </Tabs>
    </div>
  );
}
