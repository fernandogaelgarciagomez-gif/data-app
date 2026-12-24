import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { unitLabel } from '../../lessons/content';
import { loadLibrary, type ScoreEntry, type ScoreKind } from '../../score/library';
import { listImported } from '../../import/library';
import { scorePath } from '../../progress/daily';
import type { ImportedScore } from '../../progress/db';
import { useProgressStore } from '../../progress/progress';
import { useSongList } from '../../progress/activeSongLists';
import { FavoriteButton } from '../../ui/FavoriteButton';
import { FitBox } from '../../ui/FitBox';
import { Screen } from '../../ui/Screen';
import { Tabs } from '../../ui/Tabs';
import { FilterChip, matchesSearch, MySongs } from './MySongs';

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

/** Una canción de Recientes: de la Biblioteca o de Mis canciones. */
type Recent = { id: string; to: string; title: string };

/** Las últimas que se abrieron. Una que ya se borró no sale. */
function useRecents(entries: ScoreEntry[] | null): Recent[] {
  const ids = useSongList('recientes');
  const profileId = useProgressStore((state) => state.profileId);
  const [mine, setMine] = useState<ImportedScore[]>([]);
  useEffect(() => {
    if (profileId !== null) listImported().then(setMine, () => setMine([]));
  }, [profileId]);
  return ids.flatMap((id) => {
    const own = mine.find((score) => `mia-${score.id}` === id);
    const title = own?.titulo ?? entries?.find((entry) => entry.id === id)?.titulo;
    return title === undefined ? [] : [{ id, title, to: scorePath(id) }];
  });
}

/** Las canciones incluidas, por unidad. Son muchas: la lista se desplaza dentro de su panel, nunca la página. */
function Library() {
  const [entries, setEntries] = useState<ScoreEntry[] | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const favorites = useSongList('favoritas');
  const recents = useRecents(entries);

  useEffect(() => {
    loadLibrary().then(setEntries, () => setError(true));
  }, []);

  const shown = (entries ?? []).filter(
    (entry) => (!onlyFavorites || favorites.includes(entry.id)) && matchesSearch(`${entry.titulo} ${entry.compositor} ${KIND_TEXT[entry.tipo]} ${unitLabel(entry.unidad)}`, query),
  );
  const units = [...new Set(shown.map((entry) => entry.unidad))].sort((a, b) => a - b);

  return (
    <>
      {entries && (
        <div className="mb-3 flex shrink-0 flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Título, compositor o unidad…"
            aria-label="Buscar en la Biblioteca"
            className="w-60 rounded-md border border-linea bg-superficie-2 px-3 py-1.5 text-sm text-texto placeholder:text-texto-2/70"
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar la Biblioteca">
            <FilterChip active={!onlyFavorites} onClick={() => setOnlyFavorites(false)}>
              Todas ({entries.length})
            </FilterChip>
            <FilterChip active={onlyFavorites} onClick={() => setOnlyFavorites(true)}>
              ★ Favoritas
            </FilterChip>
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">
        {error && <p className="text-error">No se pudo cargar la biblioteca. Revisa que la app esté corriendo y recarga la página.</p>}
        {!entries && !error && <p className="font-datos text-sm text-texto-2">Cargando…</p>}
        {entries && shown.length === 0 && (
          <p className="text-texto-2">{onlyFavorites && query === '' ? 'Todavía no tienes favoritas aquí. Márcalas con ☆.' : 'Ninguna canción coincide con la búsqueda.'}</p>
        )}

        {recents.length > 0 && query === '' && !onlyFavorites && (
          <section aria-labelledby="recientes">
            <h2 id="recientes" className="etiqueta mb-2">
              Recientes
            </h2>
            <ul className="flex flex-wrap gap-2">
              {recents.map((song) => (
                <li key={song.id} className="max-w-full">
                  <Link to={song.to} className="block truncate rounded-md border border-linea bg-superficie/60 px-3 py-2 text-sm transition hover:border-primario hover:text-primario">
                    {song.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {units.map((unit) => (
          <section key={unit} aria-labelledby={`unidad-${unit}`}>
            <h2 id={`unidad-${unit}`} className="etiqueta mb-2">
              {unitLabel(unit)}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shown
                .filter((entry) => entry.unidad === unit)
                .map((entry) => (
                  <div key={entry.id} className="relative">
                    <Link to={`/partituras/${entry.id}`} className="tarjeta block h-full rounded-sm focus-visible:outline-offset-4">
                      <div className="tarjeta-cuerpo h-full px-4 py-3">
                        <p className="font-datos text-sm uppercase tracking-[0.18em] text-secundario">{KIND_TEXT[entry.tipo]}</p>
                        <h3 className="mt-1 font-titulo text-lg font-semibold">{entry.titulo}</h3>
                        <p className="text-sm text-texto-2">
                          {entry.compositor === 'Data' ? 'Ejercicio original' : entry.compositor} · {entry.tempo} BPM
                        </p>
                      </div>
                    </Link>
                    <FavoriteButton id={entry.id} title={entry.titulo} className="absolute! right-1 top-1" />
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
