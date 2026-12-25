// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserError } from '../errors';
import { autoLessonKey } from './autoLessonStore';
import { readReview, recordReview } from './reviewStore';
import { db } from './db';
import { readSongList, writeSongList } from './songLists';
import {
  chooseProfile,
  completeLesson,
  createProfile,
  deleteProfile,
  exportProgress,
  flushActivity,
  importProgress,
  initProgress,
  recordAttempt, songAttempts,
  setGuestMode,
  setUnits,
  toastError,
  trackNote,
  useProgressStore,
} from './progress';

const attempt = (overrides: Partial<Parameters<typeof recordAttempt>[0]> = {}) => ({
  partituraId: 'oda-alegria-facil',
  bpm: 72,
  modo: 'tiempo' as const,
  manos: 'both' as const,
  completa: true,
  cancion: false,
  precision: 0.8,
  estrellas: 2,
  ...overrides,
});

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
  useProgressStore.setState({ ready: false, profiles: [], profileId: null, lessons: {}, days: [], achievements: {}, best: {}, notesPlayed: false, toasts: [] });
  setUnits([{ id: 1, lecciones: ['u01-l01', 'u01-l02'] }]);
  await initProgress();
});

describe('progreso en IndexedDB', () => {
  it('crea el primer perfil al abrir', () => {
    const state = useProgressStore.getState();
    expect(state.profiles).toHaveLength(1);
    expect(state.profiles[0].nombre).toBe('Alumno');
    expect(state.profileId).toBe(state.profiles[0].id);
    expect(state.needsPicker).toBe(false);
  });

  it('abrir dos veces a la vez no crea dos perfiles', async () => {
    await db.delete();
    await db.open();
    await Promise.all([initProgress(), initProgress()]);
    expect(await db.perfiles.count()).toBe(1);
  });

  it('guarda intentos y el mejor de la partitura completa en modo tiempo', async () => {
    expect(await recordAttempt(attempt({ precision: 0.7 }))).toBeUndefined();
    expect(await recordAttempt(attempt({ precision: 0.9 }))).toBe(0.7);
    await recordAttempt(attempt({ precision: 1, completa: false }));
    expect(useProgressStore.getState().best['oda-alegria-facil']).toBe(0.9);
    expect(await db.intentos.count()).toBe(3);
  });

  it('completar una lección guarda las mejores estrellas y cuenta los intentos', async () => {
    await completeLesson('u01-l01', 2, 0.85);
    await completeLesson('u01-l01', 1, 0.6);
    const saved = useProgressStore.getState().lessons['u01-l01'];
    expect(saved).toMatchObject({ completada: true, estrellas: 2, mejorPrecision: 0.85, intentos: 2 });
  });

  it('da logros: primera nota y Perfecto, con aviso', async () => {
    trackNote(1000);
    await vi.waitFor(() => expect(useProgressStore.getState().achievements['primera-nota']).toBeDefined());
    await recordAttempt(attempt({ precision: 1 }));
    expect(useProgressStore.getState().achievements.perfecto).toBeDefined();
    expect(useProgressStore.getState().toasts.map((toast) => toast.text)).toContain('Logro desbloqueado: Perfecto');
  });

  it('suma el tiempo entre notas a los minutos de hoy', async () => {
    trackNote(0);
    trackNote(30_000);
    trackNote(60_000);
    flushActivity();
    await vi.waitFor(() => expect(useProgressStore.getState().days[0]?.minutos).toBe(1));
  });

  it('cada perfil tiene su propio progreso y se puede borrar', async () => {
    const first = useProgressStore.getState().profileId!;
    await completeLesson('u01-l01', 3, 1);
    const second = await createProfile('Ana', 'estrella');
    await chooseProfile(second);
    expect(useProgressStore.getState().lessons).toEqual({});
    await deleteProfile(second);
    expect(useProgressStore.getState().profileId).toBe(first);
    expect(useProgressStore.getState().lessons['u01-l01']).toBeDefined();
    expect(await db.perfiles.count()).toBe(1);
    await deleteProfile(first); // el último no se borra
    expect(await db.perfiles.count()).toBe(1);
  });

  it('exporta e importa el progreso', async () => {
    await completeLesson('u01-l01', 3, 0.97);
    await recordAttempt(attempt());
    const backup = await exportProgress();
    const other = await createProfile('Copia', 'luna');
    await chooseProfile(other);
    await importProgress(backup);
    expect(useProgressStore.getState().lessons['u01-l01'].estrellas).toBe(3);
    expect(await db.intentos.where('perfilId').equals(other).count()).toBe(1);
    await expect(importProgress('{"app":"otra"}')).rejects.toThrow('respaldo de Data');
  });

  describe('respaldo con canciones propias', () => {
    const song = (perfilId: number, titulo: string, fecha: number) => ({ perfilId, titulo, autor: '', origen: 'midi' as const, musicxml: '<x/>', tempo: 80, fecha });
    const results = async (perfilId: number) => {
      const songs = await db.biblioteca.where('perfilId').equals(perfilId).toArray();
      const attempts = await db.intentos.where('perfilId').equals(perfilId).toArray();
      return attempts.map((item) => [songs.find((score) => `mia-${score.id}` === item.partituraId)?.titulo, item.precision]);
    };
    let me: number;
    let first: number;
    let second: number;

    beforeEach(async () => {
      me = useProgressStore.getState().profileId!;
      first = await db.biblioteca.add(song(me, 'Primera', 100));
      second = await db.biblioteca.add(song(me, 'Segunda', 200));
      await recordAttempt(attempt({ partituraId: `mia-${first}`, precision: 0.6 }));
      await recordAttempt(attempt({ partituraId: `mia-${second}`, precision: 0.9, compases: [1, 0.4], numeros: [4, 5], blancos: [5] }));
      localStorage.setItem(autoLessonKey(me, `mia-${second}`), JSON.stringify({ signature: 's', index: 4, results: {} }));
      recordReview(me, `mia-${second}`, [{ from: 1, to: 4 }], true, '2026-12-24');
      writeSongList('favoritas', me, ['oda-alegria-facil', `mia-${second}`]);
      localStorage.setItem(`data:leccion:${me}:u01-l02`, JSON.stringify({ firma: 'x', resultados: { 0: {} } }));
      localStorage.setItem(autoLessonKey(me, 'oda-alegria-facil'), JSON.stringify({ signature: 'o', index: 2, results: {} }));
    });

    it('en otro perfil, cada resultado y avance sigue a su canción', async () => {
      const backup = await exportProgress();
      const other = await createProfile('Copia', 'luna');
      await chooseProfile(other);
      await importProgress(backup);
      expect(await results(other)).toEqual([['Primera', 0.6], ['Segunda', 0.9]]);
      const copy = (await db.biblioteca.where('perfilId').equals(other).toArray()).find((score) => score.titulo === 'Segunda')!;
      expect(copy.id).not.toBe(second);
      expect(copy).not.toHaveProperty('idAnterior');
      expect(useProgressStore.getState().best[`mia-${copy.id}`]).toBe(0.9);
      expect((await songAttempts(`mia-${copy.id}`))[0]).toMatchObject({ compases: [1, 0.4], numeros: [4, 5], blancos: [5] });
      expect(JSON.parse(localStorage.getItem(autoLessonKey(other, `mia-${copy.id}`))!).index).toBe(4);
      expect(JSON.parse(localStorage.getItem(autoLessonKey(other, 'oda-alegria-facil'))!).index).toBe(2);
      expect(readReview(other, `mia-${copy.id}`)).toEqual({ '1-4': { paso: 0, toca: '2026-12-25' } });
      expect(readSongList('favoritas', other)).toEqual(['oda-alegria-facil', `mia-${copy.id}`]);
      expect(localStorage.getItem(`data:leccion:${other}:u01-l02`)).toBe(localStorage.getItem(`data:leccion:${me}:u01-l02`));
      // Lo del perfil de origen no se toca
      expect(await results(me)).toEqual([['Primera', 0.6], ['Segunda', 0.9]]);
    });

    it('en la misma computadora las canciones conservan su número, y una borrada vuelve con sus resultados', async () => {
      const backup = await exportProgress();
      await db.biblioteca.delete(first);
      const later = await db.biblioteca.add(song(me, 'Después', 300));
      await importProgress(backup);
      const songs = await db.biblioteca.where('perfilId').equals(me).toArray();
      expect(songs.map((score) => score.titulo).sort()).toEqual(['Primera', 'Segunda']);
      expect(songs.find((score) => score.titulo === 'Segunda')!.id).toBe(second);
      expect(songs.find((score) => score.titulo === 'Primera')!.id).toBeGreaterThan(later);
      expect(await results(me)).toEqual([['Primera', 0.6], ['Segunda', 0.9]]);
    });

    it('un respaldo anterior, sin números, liga lo que reconoce y nunca pone un resultado en otra canción', async () => {
      const backup = JSON.parse(await exportProgress()) as { biblioteca: { idAnterior?: number }[]; pasoAPaso?: unknown; repasos?: unknown };
      for (const item of backup.biblioteca) delete item.idAnterior;
      delete backup.pasoAPaso;
      delete backup.repasos;
      await db.biblioteca.delete(first);
      await importProgress(JSON.stringify(backup));
      expect(await results(me)).toEqual([['Segunda', 0.9]]);
      expect(localStorage.getItem(autoLessonKey(me, `mia-${second}`))).not.toBeNull();
      expect(readReview(me, `mia-${second}`)).not.toEqual({});
    });
  });

  it('un archivo que no sirve se rechaza con un mensaje claro y el progreso no cambia', async () => {
    await initProgress();
    await completeLesson('u01-l01', 3, 1);
    const backup = JSON.parse(await exportProgress()) as Record<string, unknown>;

    await expect(importProgress('esto no es JSON')).rejects.toThrow('no es un respaldo de Data');
    await expect(importProgress('null')).rejects.toThrow('no es un respaldo de Data');
    // Con UserError, la pantalla muestra este mensaje y no el genérico (src/errors.ts)
    await expect(importProgress('null')).rejects.toBeInstanceOf(UserError);
    await expect(importProgress(JSON.stringify({ ...backup, intentos: undefined }))).rejects.toBeInstanceOf(UserError);
    await expect(importProgress(JSON.stringify({ ...backup, version: 2 }))).rejects.toThrow('versión más nueva');
    await expect(importProgress(JSON.stringify({ ...backup, intentos: undefined }))).rejects.toThrow('incompleto o dañado');
    await expect(importProgress(JSON.stringify({ ...backup, sesiones: [null] }))).rejects.toThrow('incompleto o dañado');
    await expect(importProgress(JSON.stringify({ ...backup, biblioteca: 'no' }))).rejects.toThrow('incompleto o dañado');
    await expect(importProgress(JSON.stringify({ ...backup, pasoAPaso: 'no' }))).rejects.toThrow('incompleto o dañado');

    expect(useProgressStore.getState().lessons['u01-l01'].estrellas).toBe(3);
    expect(await db.progreso.count()).toBe(1);
  });

  it('toastError avisa lo que falló: el mensaje del error si es para el alumno, y si no el de respaldo', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    toastError('No se pudo guardar.')(new UserError('El archivo pesa más de 10 MB.'));
    toastError('No se pudo guardar.')(new TypeError('Failed to fetch'));
    expect(useProgressStore.getState().toasts.map((toast) => toast.text).slice(-2)).toEqual(['El archivo pesa más de 10 MB.', 'No se pudo guardar.']);
    vi.restoreAllMocks();
  });
});

describe('modo exposición', () => {
  it('lo que toca una visita no cambia el perfil: ni intentos, ni minutos, ni logros; al salir se vuelve a guardar', async () => {
    const before = JSON.stringify(JSON.parse(await exportProgress()));
    setGuestMode(true);
    trackNote(1000);
    trackNote(31_000);
    flushActivity();
    expect(await recordAttempt(attempt())).toBeUndefined();
    expect(JSON.stringify(JSON.parse(await exportProgress()))).toBe(before);
    expect(useProgressStore.getState().notesPlayed).toBe(false);

    setGuestMode(false);
    await recordAttempt(attempt());
    expect(await db.intentos.count()).toBe(1);
  });
});
