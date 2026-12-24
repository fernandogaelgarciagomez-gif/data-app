import { toggleFavorite, useSongList } from '../progress/activeSongLists';

/** Estrella para marcar una canción como favorita. */
export function FavoriteButton({ id, title, className = '' }: { id: string; title: string; className?: string }) {
  const active = useSongList('favoritas').includes(id);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Favorita: ${title}`}
      title={active ? 'Quitar de favoritas' : 'Agregar a favoritas'}
      onClick={() => toggleFavorite(id)}
      className={`flex size-9 items-center justify-center rounded-md text-xl transition hover:text-tarde celular:size-10 ${active ? 'text-tarde' : 'text-texto-2'} ${className}`}
    >
      <span aria-hidden="true">{active ? '★' : '☆'}</span>
    </button>
  );
}
