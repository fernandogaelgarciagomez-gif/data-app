// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { rememberSong, toggleFavorite } from './activeSongLists';
import { useProgressStore } from './progress';
import { MAX_RECENTS, readSongList } from './songLists';

beforeEach(() => {
  localStorage.clear();
  useProgressStore.setState({ profileId: 1 });
});

describe('favoritas y recientes', () => {
  it('marcar y desmarcar una favorita, por perfil', () => {
    toggleFavorite('oda');
    toggleFavorite('mia-3');
    toggleFavorite('oda');
    expect(readSongList('favoritas', 1)).toEqual(['mia-3']);
    expect(readSongList('favoritas', 2)).toEqual([]);
  });

  it('la última abierta va primero, sin repetirse y sin pasar del máximo', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'c']) rememberSong(id);
    expect(readSongList('recientes', 1)).toEqual(['c', 'e', 'd', 'b']);
    expect(MAX_RECENTS).toBe(4);
  });

  it('una lista dañada se lee vacía', () => {
    localStorage.setItem('data:favoritas:1', '{"no":1}');
    localStorage.setItem('data:recientes:1', 'mal');
    expect([readSongList('favoritas', 1), readSongList('recientes', 1)]).toEqual([[], []]);
  });
});
