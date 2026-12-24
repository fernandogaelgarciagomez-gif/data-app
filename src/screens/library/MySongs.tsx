import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { userMessage } from '../../errors';
import { ACCEPTED, deleteImported, importFile, listImported, MAX_FILE_MB } from '../../import/library';
import { omrAvailable } from '../../import/omr';
import type { ImportedScore } from '../../progress/db';
import { toastError, useProgressStore } from '../../progress/progress';
import { useSongList } from '../../progress/activeSongLists';
import { Button } from '../../ui/Button';
import { FavoriteButton } from '../../ui/FavoriteButton';

type Origin = ImportedScore['origen'];

/** Nombre y color de la etiqueta de origen de cada canción. */
export const ORIGINS: Record<Origin, { text: string; color: string }> = {
  video: { text: 'Video', color: 'border-acento/60 bg-acento/15 text-acento' },
  mp3: { text: 'MP3 a piano', color: 'border-secundario/60 bg-secundario/15 text-secundario' },
  pdf: { text: 'PDF', color: 'border-tarde/60 bg-tarde/15 text-tarde' },
  midi: { text: 'MIDI', color: 'border-ok/60 bg-ok/15 text-ok' },
  musicxml: { text: 'MusicXML', color: 'border-primario/60 bg-primario/15 text-primario' },
  composicion: { text: 'Grabación', color: 'border-error/60 bg-error/15 text-error' },
};
const ORDER: Origin[] = ['video', 'mp3', 'pdf', 'midi', 'musicxml', 'composicion'];

/** Busca sin importar acentos ni mayúsculas: "cancion" encuentra "Canción". */
export function matchesSearch(title: string, query: string): boolean {
  const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return plain(title).includes(plain(query.trim()));
}

/** Apartado Mis canciones (Canciones → Mis canciones): lo que importaste, convertiste o grabaste, en tarjetas. */
export function MySongs() {
  const profileId = useProgressStore((state) => state.profileId);
  const best = useProgressStore((state) => state.best);
  const navigate = useNavigate();
  const [scores, setScores] = useState<ImportedScore[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const favorites = useSongList('favoritas');
  const input = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    if (profileId !== null) listImported().then(setScores, () => setScores([]));
  }, [profileId]);
  useEffect(refresh, [refresh]);

  const present = useMemo(() => ORDER.filter((item) => scores?.some((score) => score.origen === item)), [scores]);
  const shown = useMemo(
    () =>
      (scores ?? [])
        .filter((score) => (!onlyFavorites || favorites.includes(`mia-${score.id}`)) && (origin === null || score.origen === origin) && matchesSearch(score.titulo, query))
        .sort((a, b) => b.fecha - a.fecha),
    [scores, origin, query, onlyFavorites, favorites],
  );

  const remove = (id: number) =>
    void deleteImported(id).then(() => {
      setConfirmDelete(null);
      refresh();
    }, toastError('No se pudo borrar la canción.'));

  const handle = async (file: File) => {
    setMessage(null);
    if (/\.pdf$/i.test(file.name)) {
      navigate('/partituras/importar-pdf', { state: { file } });
      return;
    }
    setBusy(true);
    try {
      const id = await importFile(file);
      navigate(`/partituras/mias/${id}`);
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo importar el archivo.'));
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void handle(file);
  };

  return (
    // Se puede soltar un archivo en cualquier parte del apartado
    <div
      className="relative flex min-h-0 flex-1 flex-col gap-3"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-md border border-dashed border-linea bg-superficie/40 px-4 py-2.5">
        <Button onClick={() => input.current?.click()} disabled={busy}>
          {busy ? 'Importando…' : '+ Agregar canción'}
        </Button>
        <p className="text-sm text-texto-2">
          O suelta aquí un MusicXML o MIDI{omrAvailable() ? ', o un PDF' : ''} (máximo {MAX_FILE_MB} MB). Se guardan solo en tu computadora.
        </p>
        <input
          ref={input}
          type="file"
          accept={omrAvailable() ? `${ACCEPTED},.pdf` : ACCEPTED}
          className="hidden"
          aria-label="Elegir archivo de partitura"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handle(file);
            event.target.value = '';
          }}
        />
        {message && <p className="w-full text-sm text-tarde">{message}</p>}
      </div>

      {scores && scores.length > 0 && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nombre…"
            aria-label="Buscar en Mis canciones"
            className="w-60 rounded-md border border-linea bg-superficie-2 px-3 py-1.5 text-sm text-texto placeholder:text-texto-2/70"
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por origen">
            <FilterChip
              active={origin === null && !onlyFavorites}
              onClick={() => {
                setOrigin(null);
                setOnlyFavorites(false);
              }}
            >
              Todas ({scores.length})
            </FilterChip>
            <FilterChip active={onlyFavorites} onClick={() => setOnlyFavorites(!onlyFavorites)}>
              ★ Favoritas
            </FilterChip>
            {present.map((item) => (
              <FilterChip key={item} active={origin === item} onClick={() => setOrigin(origin === item ? null : item)}>
                {ORIGINS[item].text}
              </FilterChip>
            ))}
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {scores === null && <p className="font-datos text-sm text-texto-2">Cargando…</p>}
        {scores?.length === 0 && <EmptyState />}
        {scores && scores.length > 0 && shown.length === 0 && <p className="text-texto-2">{onlyFavorites && query === '' && origin === null ? 'Todavía no tienes favoritas aquí. Márcalas con ☆.' : 'Ninguna canción coincide con la búsqueda.'}</p>}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((score) => (
            <SongCard
              key={score.id}
              score={score}
              best={best[`mia-${score.id}`]}
              confirming={confirmDelete === score.id}
              onAskDelete={() => setConfirmDelete(score.id!)}
              onCancelDelete={() => setConfirmDelete(null)}
              onDelete={() => remove(score.id!)}
            />
          ))}
        </ul>
      </div>

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-md border-2 border-dashed border-acento bg-fondo/80">
          <p className="font-titulo text-xl text-acento">Suelta el archivo para agregarlo</p>
        </div>
      )}
    </div>
  );
}

export function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-sm transition ${active ? 'border-primario bg-primario/20 text-texto' : 'border-linea text-texto-2 hover:text-texto'}`}
    >
      {children}
    </button>
  );
}

type SongCardProps = {
  score: ImportedScore;
  best?: number;
  confirming: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
};

function SongCard({ score, best, confirming, onAskDelete, onCancelDelete, onDelete }: SongCardProps) {
  const base = `/partituras/mias/${score.id}`;
  const tag = ORIGINS[score.origen];
  const secondary = 'rounded-md border border-linea px-2.5 py-1 text-sm text-texto-2 transition hover:border-primario hover:text-texto';
  return (
    <li className="tarjeta" data-cancion={score.id}>
      <div className="tarjeta-cuerpo flex h-full flex-col gap-2 p-4">
        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-2 py-0.5 font-datos text-sm ${tag.color}`}>{tag.text}</span>
          {score.editada && <span className="font-datos text-sm text-texto-2">corregida</span>}
          <FavoriteButton id={`mia-${score.id}`} title={score.titulo} className="-my-2 -mr-2 ml-auto" />
        </div>
        <h3 className="font-titulo text-lg leading-tight font-semibold">
          <Link to={base} className="hover:text-primario">
            {score.titulo}
          </Link>
        </h3>
        <p className="font-datos text-sm text-texto-2">
          {new Date(score.fecha).toLocaleDateString('es-MX')} · {score.tempo} BPM
          {best !== undefined && <span className="text-ok"> · mejor {Math.round(best * 100)} %</span>}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Link to={base} className="rounded-md bg-gradient-to-r from-primario to-secundario px-3 py-1 text-sm font-semibold text-fondo">
            ▶ Tocar
          </Link>
          <Link to={`${base}/leccion`} className={secondary}>
            Paso a paso
          </Link>
          <Link to={`${base}/editar`} className={secondary}>
            {score.origen === 'composicion' ? 'Editar' : 'Corregir'}
          </Link>
          {confirming ? (
            <span className="flex items-center gap-2 text-sm">
              <button type="button" className="text-error hover:underline" onClick={onDelete}>
                ¿Borrar? Sí
              </button>
              <button type="button" className="text-texto-2 hover:underline" onClick={onCancelDelete}>
                No
              </button>
            </span>
          ) : (
            <button type="button" className="ml-auto text-sm text-texto-2 hover:text-error" onClick={onAskDelete}>
              Borrar
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/** Sin canciones: los cuatro caminos para tener una. */
function EmptyState() {
  const ways = [
    { to: null, title: 'Importar un archivo', text: 'MusicXML, MIDI o PDF: suéltalo aquí o usa “+ Agregar canción”.' },
    { to: '/partituras?vista=grabar', title: 'Grabar', text: 'Toca algo en tu teclado y se escribe como partitura.' },
    { to: '/partituras?vista=mp3', title: 'MP3 a piano', text: 'Convierte una canción en un arreglo para piano.' },
    { to: '/partituras?vista=video', title: 'Video a partitura', text: 'Lee un video de notas que caen.' },
  ];
  return (
    <div className="space-y-3">
      <p className="text-texto-2">Todavía no tienes canciones. Hay cuatro caminos para agregar una:</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ways.map((way) => {
          const body = (
            <div className="tarjeta-cuerpo p-4">
              <h3 className="font-titulo font-semibold">{way.title}</h3>
              <p className="mt-1 text-sm text-texto-2">{way.text}</p>
            </div>
          );
          return way.to ? (
            <Link key={way.title} to={way.to} className="tarjeta block">
              {body}
            </Link>
          ) : (
            <div key={way.title} className="tarjeta">
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}
