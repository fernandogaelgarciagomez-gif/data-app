import { Suspense, lazy } from 'react';
import { useSearchParams } from 'react-router';
import { FitBox } from '../../ui/FitBox';
import { Screen } from '../../ui/Screen';
import { Tabs } from '../../ui/Tabs';

// VexFlow pesa: cada ejercicio se descarga al abrir su pestaña.
const ReadingTool = lazy(() => import('./ReadingTool').then((m) => ({ default: m.ReadingTool })));
const RhythmTool = lazy(() => import('./RhythmTool').then((m) => ({ default: m.RhythmTool })));
const EarTool = lazy(() => import('./EarTool').then((m) => ({ default: m.EarTool })));
const ScalesTool = lazy(() => import('./ScalesTool').then((m) => ({ default: m.ScalesTool })));
const ChordTool = lazy(() => import('./ChordTool').then((m) => ({ default: m.ChordTool })));
const FreePlayScreen = lazy(() => import('../free-play/FreePlayScreen').then((m) => ({ default: m.FreePlayScreen })));

const TABS = [
  { id: 'lectura', label: 'Leer notas' },
  { id: 'ritmo', label: 'Leer ritmo' },
  { id: 'oido', label: 'Entrenar oído' },
  { id: 'escalas', label: 'Escalas' },
  { id: 'acordes', label: 'Acordes' },
  { id: 'libre', label: 'Tocar libre' },
] as const;
type View = (typeof TABS)[number]['id'];
const DEFAULT: View = 'lectura';

/** Pestaña Ejercicios (`/ejercicios`): práctica suelta fuera de las lecciones. Antes vivía en Herramientas y Tocar libre. */
export function ExercisesScreen() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('vista');
  const view: View = TABS.some((tab) => tab.id === asked) ? (asked as View) : DEFAULT;

  return (
    <Screen
      label="Práctica"
      title="Ejercicios"
      description="Lee notas y ritmos, entrena el oído, repasa escalas y acordes, o toca libre y mira cómo se escribe."
      layout="fill"
    >
      <Tabs label="Ejercicios" fill selected={view} onSelect={(next) => setParams(next === DEFAULT ? {} : { vista: next }, { replace: true })} tabs={[...TABS]}>
        <Suspense fallback={<p className="font-datos text-sm text-texto-2">Cargando…</p>}>
          {view === 'libre' ? (
            <FreePlayScreen />
          ) : (
            <FitBox>
              {view === 'lectura' && <ReadingTool />}
              {view === 'ritmo' && <RhythmTool />}
              {view === 'oido' && <EarTool />}
              {view === 'escalas' && <ScalesTool />}
              {view === 'acordes' && <ChordTool />}
            </FitBox>
          )}
        </Suspense>
      </Tabs>
    </Screen>
  );
}
