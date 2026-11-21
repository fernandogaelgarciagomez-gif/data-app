import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { unitLabel } from '../../lessons/content';
import { loadLibrary, type ScoreEntry, type ScoreKind } from '../../score/library';
import { FitBox } from '../../ui/FitBox';
import { Screen } from '../../ui/Screen';
import { Tabs } from '../../ui/Tabs';
import { MySongs } from './MySongs';

// TensorFlow.js y VexFlow pesan: se descargan al abrir su pestaña.
const ComposeTool = lazy(() => import('../tools/ComposeTool').then((m) => ({ default: m.ComposeTool })));
const Mp3Tool = lazy(() => import('../tools/Mp3Tool').then((m) => ({ default: m.Mp3Tool })));
const VideoTool = lazy(() => import('../tools/VideoTool').then((m) => ({ default: m.VideoTool })));

const KIND_TEXT: Record<ScoreKind, string> = { cancion: 'Canción', ejercicio: 'Ejercicio', ritmo: 'Ritmo' };

const TABS = [
  { id: 'biblioteca', label: 'Biblioteca' },
  { id: 'mias', label: 'Mis canciones' },
  { id: 'grabar', label: 'Grabar' },
  { id: 'mp3', label: 'MP3 a piano' },
  { id: 'video', label: 'Video a partitura' },
] as const;
type View = (typeof TABS)[number]['id'];
const DEFAULT: View = 'biblioteca';

/** Pestaña Canciones (`/partituras`): las incluidas, las tuyas y las tres formas de hacer una nueva. */
export function LibraryScreen() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('vista');
  const view: View = TABS.some((tab) => tab.id === asked) ? (asked as View) : DEFAULT;

  return (
    <Screen
      label="Repertorio"
      title="Canciones"
      description="Abre una canción y tócala con la partitura o con las notas que caen. En Mis canciones están las que agregaste tú."
      layout="fill"
    >
      <Tabs label="Canciones" fill selected={view} onSelect={(next) => setParams(next === DEFAULT ? {} : { vista: next }, { replace: true })} tabs={[...TABS]}>
        <Suspense fallback={<p className="font-datos text-sm text-texto-2">Cargando…</p>}>
          {view === 'biblioteca' && <Library />}
          {view === 'mias' && <MySongs />}
          {view === 'grabar' && (
            <FitBox>
              <ComposeTool />
            </FitBox>
          )}
          {view === 'mp3' && (
            <FitBox>
              <Mp3Tool />
            </FitBox>
          )}
          {view === 'video' && (
            <FitBox>
              <VideoTool />
            </FitBox>
          )}
        </Suspense>
      </Tabs>
    </Screen>
  );
}

/** Las canciones incluidas, por unidad. Son muchas: la lista se desplaza dentro de su panel, nunca la página. */
function Library() {
  const [entries, setEntries] = useState<ScoreEntry[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadLibrary().then(setEntries, () => setError(true));
  }, []);

  const units = entries ? [...new Set(entries.map((entry) => entry.unidad))].sort((a, b) => a - b) : [];

  return (
    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">
      {error && <p className="text-error">No se pudo cargar la biblioteca. Revisa que la app esté corriendo y recarga la página.</p>}
      {!entries && !error && <p className="font-datos text-sm text-texto-2">Cargando…</p>}

      {units.map((unit) => (
        <section key={unit} aria-labelledby={`unidad-${unit}`}>
          <h2 id={`unidad-${unit}`} className="etiqueta mb-2">
            {unitLabel(unit)}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {entries!
              .filter((entry) => entry.unidad === unit)
              .map((entry) => (
                <Link key={entry.id} to={`/partituras/${entry.id}`} className="tarjeta block rounded-sm focus-visible:outline-offset-4">
                  <div className="tarjeta-cuerpo h-full px-4 py-3">
                    <p className="font-datos text-sm uppercase tracking-[0.18em] text-secundario">{KIND_TEXT[entry.tipo]}</p>
                    <h3 className="mt-1 font-titulo text-lg font-semibold">{entry.titulo}</h3>
                    <p className="text-sm text-texto-2">
                      {entry.compositor === 'Data' ? 'Ejercicio original' : entry.compositor} · {entry.tempo} BPM
                    </p>
                  </div>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
