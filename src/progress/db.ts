// Base de datos local (IndexedDB con Dexie), docs/06-modelo-de-datos.md. Todo va por perfil:
// una computadora puede tener varios alumnos. La sincronización con Supabase llega cuando exista el proyecto.
import Dexie, { type Table } from 'dexie';

export type Profile = { id?: number; nombre: string; avatar: string; creado: number };

export type LessonProgress = {
  perfilId: number;
  leccionId: string;
  completada: boolean;
  /** 0–1, promedio de los pasos calificados del mejor intento. */
  mejorPrecision: number;
  estrellas: number;
  intentos: number;
  fechaPrimera: number;
  fechaUltima: number;
};

export type Attempt = {
  id?: number;
  perfilId: number;
  partituraId: string;
  leccionId?: string;
  fecha: number;
  bpm: number;
  modo: 'espera' | 'tiempo';
  manos: 'both' | 'right' | 'left';
  /** La partitura completa con ambas manos (cuenta para el mejor intento). */
  completa: boolean;
  /** Paso de canción de una lección o partitura de tipo canción. */
  cancion: boolean;
  precision: number;
  estrellas: number;
  conteos?: { ok: number; tarde: number; error: number; omitida: number; extra: number };
  /** Precisión por compás (0–1, null si el compás no tiene notas). */
  compases?: (number | null)[];
  /** El número de compás de cada resultado de `compases` (desde el 2026-12-24). */
  numeros?: number[];
  /** De memoria: los compases donde se quedó en blanco (desde el 2026-12-24). */
  blancos?: number[];
};

export type EarnedAchievement = { perfilId: number; logroId: string; fecha: number };

/** Partitura importada o compuesta por el alumno; se guarda como MusicXML (formato interno único). */
export type ImportedScore = {
  id?: number;
  perfilId: number;
  titulo: string;
  autor: string;
  origen: 'musicxml' | 'midi' | 'pdf' | 'mp3' | 'video' | 'composicion';
  musicxml: string;
  tempo: number;
  fecha: number;
  /** Se corrigió con el editor (se reescribió sin matices ni ligaduras de expresión). */
  editada?: boolean;
};

/** Minutos practicados por día (AAAA-MM-DD, hora local). */
export type PracticeDay = { perfilId: number; fecha: string; minutos: number };

export class DataDb extends Dexie {
  perfiles!: Table<Profile, number>;
  progreso!: Table<LessonProgress, [number, string]>;
  intentos!: Table<Attempt, number>;
  logros!: Table<EarnedAchievement, [number, string]>;
  sesiones!: Table<PracticeDay, [number, string]>;
  biblioteca!: Table<ImportedScore, number>;

  constructor(name = 'data') {
    super(name);
    this.version(1).stores({
      perfiles: '++id',
      progreso: '[perfilId+leccionId], perfilId',
      intentos: '++id, perfilId, [perfilId+partituraId]',
      logros: '[perfilId+logroId], perfilId',
      sesiones: '[perfilId+fecha], perfilId',
    });
    // Semana 6: partituras importadas
    this.version(2).stores({ biblioteca: '++id, perfilId' });
  }
}

export const db = new DataDb();
