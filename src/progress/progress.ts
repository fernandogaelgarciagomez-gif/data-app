// Progreso del alumno: perfiles, lecciones, intentos, minutos por día y logros, guardados en IndexedDB.
// La pantalla lee el estado de useProgressStore; las funciones de aquí escriben en la base y lo refrescan.
import { create } from 'zustand';
import { readStored, writeStored } from '../state/storage';
import { readReviews, replaceReviews, type SavedReview } from './reviewStore';
import { readDrafts, replaceDrafts, type SavedDraft } from './lessonDraft';
import { readSongList, writeSongList } from './songLists';
import { readAutoLessons, replaceAutoLessons, type SavedAutoLesson } from './autoLessonStore';
import { db, type Attempt, type ImportedScore, type LessonProgress, type PracticeDay, type Profile } from './db';
import { ACHIEVEMENTS, activityGap, completedUnits, earnedAchievements, localDay, streakDays, type AchievementId, type UnitInfo } from './rules';
import { UserError, userMessage } from '../errors';

const ACTIVE_PROFILE_KEY = 'data.perfil';
const FLUSH_MS = 15_000;

export const AVATARS = ['oso', 'estrella', 'cohete', 'nota', 'rayo', 'luna'] as const;
export type Avatar = (typeof AVATARS)[number];

type Toast = { id: number; text: string };

type ProgressState = {
  ready: boolean;
  profiles: Profile[];
  profileId: number | null;
  /** Hay varios perfiles y todavía no se eligió uno en esta visita. */
  needsPicker: boolean;
  lessons: Record<string, LessonProgress>;
  days: PracticeDay[];
  /** logroId → fecha */
  achievements: Record<string, number>;
  /** Mejor precisión de la partitura completa con ambas manos, en modo tiempo. */
  best: Record<string, number>;
  notesPlayed: boolean;
  /** Sube con cada intento guardado, para volver a leer lo que depende de ellos. */
  attemptsSaved: number;
  toasts: Toast[];
};

export const useProgressStore = create<ProgressState>(() => ({
  ready: false,
  profiles: [],
  profileId: null,
  needsPicker: false,
  lessons: {},
  days: [],
  achievements: {},
  best: {},
  notesPlayed: false,
  attemptsSaved: 0,
  toasts: [],
}));

const set = useProgressStore.setState;
const get = useProgressStore.getState;

// Las unidades las da el contenido (unidades.json); se registran al cargar la ruta.
let units: UnitInfo[] = [];
export function setUnits(list: UnitInfo[]): void {
  units = list;
}

let nextToast = 0;
export function pushToast(text: string): void {
  const id = nextToast++;
  set((state) => ({ toasts: [...state.toasts, { id, text }] }));
  window.setTimeout(() => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })), 4500);
}

/**
 * Para una promesa que nadie espera (un clic que guarda o borra): si falla, el alumno lo ve en un aviso
 * en vez de que no pase nada. Uso: `void guardar().catch(toastError('No se pudo guardar.'))`.
 */
export function toastError(fallback: string): (error: unknown) => void {
  return (error) => pushToast(userMessage(error, fallback));
}

function requireProfile(): number {
  const id = get().profileId;
  if (id === null) throw new Error('No hay un perfil activo');
  return id;
}

/** El perfil activo. Si la app apenas está abriendo, espera a que termine de cargarlo en vez de fallar. */
export function activeProfile(timeoutMs = 15_000): Promise<number> {
  const id = get().profileId;
  if (id !== null) return Promise.resolve(id);
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      unsubscribe();
      reject(new UserError('No se pudo abrir tu perfil. Recarga la página e intenta de nuevo.'));
    }, timeoutMs);
    const unsubscribe = useProgressStore.subscribe((state) => {
      if (state.profileId === null) return;
      window.clearTimeout(timer);
      unsubscribe();
      resolve(state.profileId);
    });
  });
}

let guest = false;

/** Mientras toca una visita (modo exposición), nada se guarda en el perfil: ni intentos, ni minutos, ni logros. */
export function setGuestMode(on: boolean): void {
  if (on) flushActivity();
  guest = on;
  lastNoteAt = null;
}

let starting: Promise<void> | null = null;

/** Abre la base, crea el primer perfil si no hay ninguno y carga el activo. Se puede llamar varias veces. */
export function initProgress(): Promise<void> {
  starting ??= openProgress().finally(() => {
    starting = null;
  });
  return starting;
}

async function openProgress(): Promise<void> {
  // Dentro de una transacción: si dos pestañas abren a la vez, solo una crea el primer perfil.
  const profiles = await db.transaction('rw', db.perfiles, async () => {
    if ((await db.perfiles.count()) === 0) await db.perfiles.add({ nombre: 'Alumno', avatar: 'oso', creado: Date.now() });
    return db.perfiles.toArray();
  });
  const saved = Number(readStored(ACTIVE_PROFILE_KEY));
  const active = profiles.find((profile) => profile.id === saved) ?? profiles[0];
  set({ profiles, needsPicker: profiles.length > 1 });
  await loadProfile(active.id!);
}

export async function loadProfile(id: number): Promise<void> {
  flushActivity();
  writeStored(ACTIVE_PROFILE_KEY, String(id));
  const [lessons, days, earned, attempts] = await Promise.all([
    db.progreso.where('perfilId').equals(id).toArray(),
    db.sesiones.where('perfilId').equals(id).toArray(),
    db.logros.where('perfilId').equals(id).toArray(),
    db.intentos.where('perfilId').equals(id).toArray(),
  ]);
  const best: Record<string, number> = {};
  for (const attempt of attempts) {
    if (attempt.completa && attempt.modo === 'tiempo') best[attempt.partituraId] = Math.max(best[attempt.partituraId] ?? 0, attempt.precision);
  }
  set({
    ready: true,
    profileId: id,
    lessons: Object.fromEntries(lessons.map((lesson) => [lesson.leccionId, lesson])),
    days,
    achievements: Object.fromEntries(earned.map((item) => [item.logroId, item.fecha])),
    best,
    notesPlayed: earned.some((item) => item.logroId === 'primera-nota'),
  });
}

export async function chooseProfile(id: number): Promise<void> {
  await loadProfile(id);
  set({ needsPicker: false });
}

export async function createProfile(nombre: string, avatar: Avatar): Promise<number> {
  const id = await db.perfiles.add({ nombre: nombre.trim() || 'Alumno', avatar, creado: Date.now() });
  set({ profiles: await db.perfiles.toArray() });
  return id;
}

export async function renameProfile(id: number, nombre: string, avatar: Avatar): Promise<void> {
  await db.perfiles.update(id, { nombre: nombre.trim() || 'Alumno', avatar });
  set({ profiles: await db.perfiles.toArray() });
}

/** Borra un perfil con todo su progreso. No deja borrar el último. */
export async function deleteProfile(id: number): Promise<void> {
  const profiles = await db.perfiles.toArray();
  if (profiles.length <= 1) return;
  await db.transaction('rw', [db.perfiles, db.progreso, db.intentos, db.logros, db.sesiones, db.biblioteca], async () => {
    await db.perfiles.delete(id);
    await db.progreso.where('perfilId').equals(id).delete();
    await db.intentos.where('perfilId').equals(id).delete();
    await db.logros.where('perfilId').equals(id).delete();
    await db.sesiones.where('perfilId').equals(id).delete();
    await db.biblioteca.where('perfilId').equals(id).delete();
  });
  replaceDrafts(id, []);
  replaceAutoLessons(id, []);
  replaceReviews(id, []);
  writeSongList('favoritas', id, []);
  writeSongList('recientes', id, []);
  const remaining = await db.perfiles.toArray();
  set({ profiles: remaining, needsPicker: false });
  if (get().profileId === id) await loadProfile(remaining[0].id!);
}

export type NewAttempt = Omit<Attempt, 'id' | 'perfilId' | 'fecha'>;

/** Guarda un intento. Devuelve el mejor anterior de la partitura completa (si este intento lo es). */
export async function recordAttempt(attempt: NewAttempt): Promise<number | undefined> {
  if (guest) return undefined;
  const perfilId = requireProfile();
  const previous = attempt.completa && attempt.modo === 'tiempo' ? get().best[attempt.partituraId] : undefined;
  await db.intentos.add({ ...attempt, perfilId, fecha: Date.now() });
  set((state) => ({ attemptsSaved: state.attemptsSaved + 1 }));
  if (attempt.completa && attempt.modo === 'tiempo' && attempt.precision > (previous ?? -1)) {
    set((state) => ({ best: { ...state.best, [attempt.partituraId]: attempt.precision } }));
  }
  await checkAchievements();
  return previous;
}

/** Los intentos del perfil activo en una partitura. */
export async function songAttempts(partituraId: string): Promise<Attempt[]> {
  const perfilId = await activeProfile();
  return db.intentos.where('[perfilId+partituraId]').equals([perfilId, partituraId]).toArray();
}

/** Los intentos del perfil activo desde hace `days` días, para armar la práctica de hoy (src/progress/daily.ts). */
export async function recentAttempts(days: number, now = Date.now()): Promise<Attempt[]> {
  const perfilId = await activeProfile();
  const since = now - days * 86_400_000;
  return db.intentos
    .where('perfilId')
    .equals(perfilId)
    .filter((attempt) => attempt.fecha >= since)
    .toArray();
}

/** Marca una lección como completada y guarda su mejor resultado. */
export async function completeLesson(leccionId: string, estrellas: number, precision: number): Promise<void> {
  const perfilId = requireProfile();
  const now = Date.now();
  const current = await db.progreso.get([perfilId, leccionId]);
  const better = !current || precision > current.mejorPrecision;
  const saved: LessonProgress = {
    perfilId,
    leccionId,
    completada: true,
    mejorPrecision: better ? precision : current!.mejorPrecision,
    estrellas: Math.max(estrellas, current?.estrellas ?? 0),
    intentos: (current?.intentos ?? 0) + 1,
    fechaPrimera: current?.fechaPrimera ?? now,
    fechaUltima: now,
  };
  await db.progreso.put(saved);
  set((state) => ({ lessons: { ...state.lessons, [leccionId]: saved } }));
  await checkAchievements();
}

/** Revisa los logros y guarda los nuevos, con un aviso en pantalla. */
export async function checkAchievements(): Promise<void> {
  const perfilId = requireProfile();
  const state = get();
  const attempts = await db.intentos.where('perfilId').equals(perfilId).toArray();
  const completed = new Set(Object.values(state.lessons).filter((lesson) => lesson.completada).map((lesson) => lesson.leccionId));
  const earned = earnedAchievements({
    notesPlayed: state.notesPlayed,
    attempts,
    unitsDone: completedUnits(units, completed),
    streak: streakDays(state.days, localDay(Date.now())),
  });
  const fresh = earned.filter((id) => !(id in state.achievements));
  if (fresh.length === 0) return;
  const fecha = Date.now();
  await db.logros.bulkPut(fresh.map((logroId) => ({ perfilId, logroId, fecha })));
  set((current) => ({ achievements: { ...current.achievements, ...Object.fromEntries(fresh.map((id) => [id, fecha])) } }));
  for (const id of fresh) pushToast(`Logro desbloqueado: ${ACHIEVEMENTS.find((item) => item.id === id)?.titulo ?? id}`);
}

/** Otorga un logro que no sale de los intentos ni de las lecciones (por ejemplo, "Oído fino" en Herramientas). */
export async function grantAchievement(id: AchievementId): Promise<void> {
  const perfilId = get().profileId;
  if (perfilId === null || id in get().achievements) return;
  const fecha = Date.now();
  await db.logros.put({ perfilId, logroId: id, fecha });
  set((current) => ({ achievements: { ...current.achievements, [id]: fecha } }));
  pushToast(`Logro desbloqueado: ${ACHIEVEMENTS.find((item) => item.id === id)?.titulo ?? id}`);
}

// ---------- Tiempo de práctica ----------
let lastNoteAt: number | null = null;
let pendingMs = 0;
let flushTimer = 0;

/** Cada nota tocada suma la pausa desde la anterior (si fue de un minuto o menos) a los minutos de hoy. */
export function trackNote(t: number): void {
  if (guest || get().profileId === null) return;
  pendingMs += activityGap(lastNoteAt, t);
  lastNoteAt = t;
  if (!get().notesPlayed) {
    set({ notesPlayed: true });
    void checkAchievements();
  }
  if (!flushTimer) flushTimer = window.setTimeout(flushActivity, FLUSH_MS);
}

/** Pasa el tiempo acumulado a la base. Se llama cada 15 s, al cambiar de perfil y al ocultar la página. */
export function flushActivity(): void {
  window.clearTimeout(flushTimer);
  flushTimer = 0;
  const perfilId = get().profileId;
  if (perfilId === null || pendingMs <= 0) return;
  const minutes = pendingMs / 60_000;
  pendingMs = 0;
  const fecha = localDay(Date.now());
  void (async () => {
    const current = await db.sesiones.get([perfilId, fecha]);
    const saved = { perfilId, fecha, minutos: (current?.minutos ?? 0) + minutes };
    await db.sesiones.put(saved);
    set((state) => ({ days: [...state.days.filter((day) => day.fecha !== fecha), saved] }));
    await checkAchievements();
  })();
}

// ---------- Respaldo ----------
type Backup = {
  app: 'data';
  version: 1;
  perfil: Pick<Profile, 'nombre' | 'avatar'>;
  progreso: Omit<LessonProgress, 'perfilId'>[];
  intentos: Omit<Attempt, 'perfilId' | 'id'>[];
  logros: { logroId: string; fecha: number }[];
  sesiones: Omit<PracticeDay, 'perfilId'>[];
  /**
   * Partituras importadas (desde la semana 6; los respaldos anteriores no la traen). `idAnterior` es su número en la
   * computadora de origen: los resultados y el avance la nombran como `mia-<número>` (desde el 2026-12-23).
   */
  biblioteca?: (Omit<ImportedScore, 'perfilId' | 'id'> & { idAnterior?: number })[];
  /** Avance de Aprender paso a paso (desde el 2026-12-23). */
  pasoAPaso?: SavedAutoLesson[];
  /** Fechas del Repaso del día (desde el 2026-12-24). */
  repasos?: SavedReview[];
  /** Lecciones a medias y canciones favoritas (desde el 2026-12-23). */
  lecciones?: SavedDraft[];
  favoritas?: { partituraId: string }[];
};

const BACKUP_LISTS = ['progreso', 'intentos', 'logros', 'sesiones'] as const;
/** Las que un respaldo más viejo puede no traer. */
const OPTIONAL_LISTS = ['biblioteca', 'pasoAPaso', 'repasos', 'lecciones', 'favoritas'] as const;

/**
 * Revisa el archivo antes de tocar el progreso guardado: un archivo cualquiera, un respaldo cortado
 * o uno de una versión más nueva se rechazan con un mensaje que el alumno entiende.
 */
export function parseBackup(json: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new UserError('El archivo no es un respaldo de Data Piano.');
  }
  if (typeof data !== 'object' || data === null) throw new UserError('El archivo no es un respaldo de Data Piano.');
  const backup = data as Partial<Record<keyof Backup, unknown>>;
  if (backup.app !== 'data') throw new UserError('El archivo no es un respaldo de Data Piano.');
  if (typeof backup.version === 'number' && backup.version > 1) {
    throw new UserError('Este respaldo es de una versión más nueva de Data Piano. Actualiza la app y vuelve a importarlo.');
  }
  const isList = (value: unknown) => Array.isArray(value) && value.every((item) => typeof item === 'object' && item !== null);
  const complete = BACKUP_LISTS.every((list) => isList(backup[list])) && OPTIONAL_LISTS.every((list) => backup[list] === undefined || isList(backup[list]));
  if (backup.version !== 1 || !complete) throw new UserError('El respaldo está incompleto o dañado. Tu progreso no cambió.');
  return data as Backup;
}

/** El progreso del perfil activo como JSON, para "Exportar mi progreso". */
export async function exportProgress(): Promise<string> {
  const perfilId = await activeProfile();
  const profile = await db.perfiles.get(perfilId);
  const strip = <T extends { perfilId: number; id?: number }>({ perfilId: _p, id: _i, ...rest }: T) => rest;
  const backup: Backup = {
    app: 'data',
    version: 1,
    perfil: { nombre: profile?.nombre ?? 'Alumno', avatar: profile?.avatar ?? 'oso' },
    progreso: (await db.progreso.where('perfilId').equals(perfilId).toArray()).map(strip),
    intentos: (await db.intentos.where('perfilId').equals(perfilId).toArray()).map(strip),
    logros: (await db.logros.where('perfilId').equals(perfilId).toArray()).map(strip),
    sesiones: (await db.sesiones.where('perfilId').equals(perfilId).toArray()).map(strip),
    biblioteca: (await db.biblioteca.where('perfilId').equals(perfilId).toArray()).map((score) => ({ ...strip(score), idAnterior: score.id })),
    pasoAPaso: readAutoLessons(perfilId),
    repasos: readReviews(perfilId),
    lecciones: readDrafts(perfilId),
    favoritas: readSongList('favoritas', perfilId).map((partituraId) => ({ partituraId })),
  };
  return JSON.stringify(backup, null, 2);
}

/**
 * Cambia las canciones del perfil por las del respaldo y devuelve cómo quedó el número de cada una (anterior → nuevo).
 * Una canción que ya estaba aquí (misma fecha de alta) conserva su número; las demás reciben uno que nunca se ha usado,
 * para que nada guardado apunte a otra canción.
 */
async function restoreLibrary(perfilId: number, scores: NonNullable<Backup['biblioteca']>): Promise<Map<number, number>> {
  const ids = new Map<number, number>();
  const mine = db.biblioteca.where('perfilId').equals(perfilId);
  const here = await mine.toArray();
  await mine.delete();
  for (const { idAnterior, ...score } of scores) {
    const sameDate = here.filter((item) => item.fecha === score.fecha);
    const match = sameDate.find((item) => item.id === idAnterior) ?? sameDate[0];
    if (match) here.splice(here.indexOf(match), 1);
    const id = await db.biblioteca.add({ ...score, perfilId, ...(match && { id: match.id }) });
    // Un respaldo viejo no trae el número: solo se conoce si la canción sigue en esta computadora
    const before = idAnterior ?? match?.id;
    if (before !== undefined) ids.set(before, id);
  }
  return ids;
}

/** Pasa al número nuevo lo que habla de una canción propia. Lo de una canción que no viene en el respaldo se quita. */
function relink<T extends { partituraId: string }>(items: T[], ids: Map<number, number>): T[] {
  return items.flatMap((item) => {
    if (!item.partituraId?.startsWith('mia-')) return [item];
    const id = ids.get(Number(item.partituraId.slice(4)));
    return id === undefined ? [] : [{ ...item, partituraId: `mia-${id}` }];
  });
}

/** Reemplaza el progreso del perfil activo con un respaldo. */
export async function importProgress(json: string): Promise<void> {
  const backup = parseBackup(json);
  const perfilId = await activeProfile();
  const ids = await db.transaction('rw', [db.perfiles, db.progreso, db.intentos, db.logros, db.sesiones, db.biblioteca], async () => {
    const restored = backup.biblioteca && (await restoreLibrary(perfilId, backup.biblioteca));
    const attempts = restored ? relink(backup.intentos, restored) : backup.intentos;
    await db.progreso.where('perfilId').equals(perfilId).delete();
    await db.intentos.where('perfilId').equals(perfilId).delete();
    await db.logros.where('perfilId').equals(perfilId).delete();
    await db.sesiones.where('perfilId').equals(perfilId).delete();
    await db.progreso.bulkAdd(backup.progreso.map((item) => ({ ...item, perfilId })));
    await db.intentos.bulkAdd(attempts.map((item) => ({ ...item, perfilId })));
    await db.logros.bulkAdd(backup.logros.map((item) => ({ ...item, perfilId })));
    await db.sesiones.bulkAdd(backup.sesiones.map((item) => ({ ...item, perfilId })));
    return restored;
  });
  const relinked = <T extends { partituraId: string }>(items: T[]) => (ids ? relink(items, ids) : items);
  // Un respaldo anterior al 2026-12-23 no trae estas listas: se deja lo que hay
  if (backup.pasoAPaso) {
    replaceAutoLessons(perfilId, relinked(backup.pasoAPaso));
    // Van con ese avance: sin fechas en el respaldo, lo ya superado toca hoy
    replaceReviews(perfilId, relinked(backup.repasos ?? []));
  }
  if (backup.lecciones) replaceDrafts(perfilId, backup.lecciones);
  if (backup.favoritas) writeSongList('favoritas', perfilId, relinked(backup.favoritas).map((item) => item.partituraId));
  await loadProfile(perfilId);
}
