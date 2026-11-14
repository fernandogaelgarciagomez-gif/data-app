import { Suspense, lazy } from 'react';
import { useSearchParams } from 'react-router';
import { Tabs } from '../../ui/Tabs';

// VexFlow y TensorFlow.js pesan: cada herramienta se descarga al abrir su pestaña.
const ChordTool = lazy(() => import('./ChordTool').then((m) => ({ default: m.ChordTool })));
const EarTool = lazy(() => import('./EarTool').then((m) => ({ default: m.EarTool })));
const ReadingTool = lazy(() => import('./ReadingTool').then((m) => ({ default: m.ReadingTool })));
const ScalesTool = lazy(() => import('./ScalesTool').then((m) => ({ default: m.ScalesTool })));
const RhythmTool = lazy(() => import('./RhythmTool').then((m) => ({ default: m.RhythmTool })));
const Mp3Tool = lazy(() => import('./Mp3Tool').then((m) => ({ default: m.Mp3Tool })));
const ComposeTool = lazy(() => import('./ComposeTool').then((m) => ({ default: m.ComposeTool })));
const VideoTool = lazy(() => import('./VideoTool').then((m) => ({ default: m.VideoTool })));

const VIEWS = ['acordes', 'oido', 'lectura', 'escalas', 'ritmo', 'componer', 'mp3', 'video'] as const;
type View = (typeof VIEWS)[number];

export function ToolsScreen() {
  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.includes(params.get('vista') as View) ? (params.get('vista') as View) : 'acordes';

  return (
    <div className="space-y-6">
      <header>
        <p className="etiqueta mb-2">Utilidades</p>
        <h1 className="texto-neon font-titulo text-4xl font-bold">Herramientas</h1>
        <p className="mt-1 text-texto-2">Detector de acordes, entrenamiento de oído, lectura a primera vista, escalas con digitación, lectura de ritmo, composición, MP3 a piano y video a partitura. El metrónomo tiene su propia pestaña.</p>
      </header>

      <Tabs
        label="Herramientas"
        selected={view}
        onSelect={(next) => setParams(next === 'acordes' ? {} : { vista: next }, { replace: true })}
        tabs={[
          { id: 'acordes', label: 'Acordes' },
          { id: 'oido', label: 'Oído' },
          { id: 'lectura', label: 'Lectura' },
          { id: 'escalas', label: 'Escalas' },
          { id: 'ritmo', label: 'Ritmo' },
          { id: 'componer', label: 'Componer' },
          { id: 'mp3', label: 'MP3 a piano' },
          { id: 'video', label: 'Video a partitura' },
        ]}
      >
        <div className="pt-5">
          <Suspense fallback={<p className="font-datos text-sm text-texto-2">Cargando…</p>}>
            {view === 'acordes' && <ChordTool />}
            {view === 'oido' && <EarTool />}
            {view === 'lectura' && <ReadingTool />}
            {view === 'escalas' && <ScalesTool />}
            {view === 'ritmo' && <RhythmTool />}
            {view === 'componer' && <ComposeTool />}
            {view === 'mp3' && <Mp3Tool />}
            {view === 'video' && <VideoTool />}
          </Suspense>
        </div>
      </Tabs>
    </div>
  );
}
