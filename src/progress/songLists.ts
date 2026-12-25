// Canciones favoritas y recientes (docs/07-pantallas.md, "Canciones"), por perfil, en localStorage. Se guarda el id de la
// partitura: el de la Biblioteca o `mia-<número>` si es de Mis canciones.
import { create } from 'zustand';
import { readStored, safeStorage, writeStored } from '../state/storage';

export const MAX_RECENTS = 4;
export type ListName = 'favoritas' | 'recientes';

const keyOf = (name: ListName, profileId: number) => `data:${name}:${profileId}`;

export function readSongList(name: ListName, profileId: number): string[] {
  try {
    const saved: unknown = JSON.parse(readStored(keyOf(name, profileId)) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Sube con cada cambio, para que se vuelva a leer lo guardado. */
export const useSongListVersion = create(() => ({ version: 0 }));

export function writeSongList(name: ListName, profileId: number, ids: string[]): void {
  if (ids.length === 0) safeStorage.removeItem(keyOf(name, profileId));
  else writeStored(keyOf(name, profileId), JSON.stringify(ids));
  useSongListVersion.setState((state) => ({ version: state.version + 1 }));
}
