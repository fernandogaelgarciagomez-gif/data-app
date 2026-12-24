// Favoritas y recientes del perfil activo, para las pantallas.
import { useEffect, useMemo } from 'react';
import { useProgressStore } from './progress';
import { MAX_RECENTS, readSongList, useSongListVersion, writeSongList, type ListName } from './songLists';

export function toggleFavorite(id: string): void {
  const { profileId } = useProgressStore.getState();
  if (profileId === null) return;
  const current = readSongList('favoritas', profileId);
  writeSongList('favoritas', profileId, current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
}

/** La última que se abrió va primero. */
export function rememberSong(id: string): void {
  const { profileId } = useProgressStore.getState();
  if (profileId === null) return;
  writeSongList('recientes', profileId, [id, ...readSongList('recientes', profileId).filter((item) => item !== id)].slice(0, MAX_RECENTS));
}

export function useSongList(name: ListName): string[] {
  const profileId = useProgressStore((state) => state.profileId);
  const version = useSongListVersion((state) => state.version);
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- `version` avisa que lo guardado cambió
  return useMemo(() => (profileId === null ? [] : readSongList(name, profileId)), [name, profileId, version]);
}

/** Anota en Recientes la canción abierta, en cuanto se sabe cuál es y de qué perfil. */
export function useRememberSong(id: string | undefined): void {
  const profileId = useProgressStore((state) => state.profileId);
  useEffect(() => {
    if (id && profileId !== null) rememberSong(id);
  }, [id, profileId]);
}
