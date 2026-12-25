// Contenido de las lecciones (public/contenido), con el formato de docs/06-modelo-de-datos.md.
import { fetchContent } from '../fetchContent';

/**
 * Una unidad de la ruta. Las unidades `extra` (como la de acordes) no bloquean la ruta principal:
 * se abren al completar la unidad `despuesDe`.
 */
export type Unit = { id: number; titulo: string; lecciones: string[]; icono: string; extra?: boolean; despuesDe?: number };

/** La unidad extra de acordes; sus lecciones se numeran A.1, A.2… */
export const EXTRA_UNIT_ID = 11;

export function unitLabel(id: number): string {
  return id === EXTRA_UNIT_ID ? 'Unidad extra' : `Unidad ${id}`;
}

export type Staff = { clave: 'sol' | 'fa' | 'ninguna'; notas: string[] };

export type Step =
  | { tipo: 'explicacion'; texto: string; imagen?: string; video?: string; metronomo?: number; repaso?: boolean }
  | {
      tipo: 'pruebalo';
      instruccion: string;
      esperado?: string[];
      algunaDe?: string[];
      todas?: string[];
      acorde?: string[];
      rango?: [string, string];
      fuerza?: 'suave' | 'fuerte';
      pentagrama?: Staff;
      pista?: string;
      repaso?: boolean;
    }
  | { tipo: 'quiz'; pregunta: string; opciones: string[]; correcta: number; imagen?: string; pentagrama?: Staff; repaso?: boolean }
  | { tipo: 'ejercicio' | 'cancion'; partitura: string; tempo: number; modo: 'espera' | 'tiempo'; manos?: 'der' | 'izq' | 'ambas'; minimo?: number; repaso?: boolean; /** Se puede saltar y no baja las estrellas de la lección. */ opcional?: boolean }
  | { tipo: 'ritmo'; partitura: string; tecla: string; tempo: number; minimo?: number; repaso?: boolean }
  | { tipo: 'lectura'; rango: [string, string]; clave: 'sol' | 'fa' | 'ninguna'; aciertos: number; titulo?: string; repaso?: boolean }
  | { tipo: 'oido'; modo: 'intervalo'; opciones: string[]; rondas: number; aciertos?: number; titulo?: string; repaso?: boolean }
  | { tipo: 'capsula'; markdown: string; repaso?: boolean };

export type Lesson = {
  id: string;
  unidad: number;
  titulo: string;
  duracionMin: number;
  objetivos: string[];
  pasos: Step[];
  ayudas?: { nombresNotas?: boolean; colores?: boolean; dedos?: boolean };
  desbloquea?: string;
};

const BASE = '/contenido/';

async function getJson<T>(path: string): Promise<T> {
  const response = await fetchContent(`${BASE}${path}`);
  if (!response.ok) throw new Error(`No se pudo leer ${path} (${response.status})`);
  return response.json() as Promise<T>;
}

let units: Promise<Unit[]> | null = null;

export function loadUnits(): Promise<Unit[]> {
  units ??= getJson<Unit[]>('unidades.json');
  units.catch(() => {
    units = null; // permite reintentar
  });
  return units;
}

export function loadLesson(id: string): Promise<Lesson> {
  return getJson<Lesson>(`lecciones/${id}.json`);
}

export async function loadText(path: string): Promise<string> {
  const response = await fetchContent(`${BASE}${path}`);
  if (!response.ok) throw new Error(`No se pudo leer ${path} (${response.status})`);
  return response.text();
}

/** "u06-l01" → "6.1"; "ua-l02" (unidad extra) → "A.2" */
export function lessonNumber(id: string): string {
  const match = /^u(\d+|a)-l(\d+)$/.exec(id);
  if (!match) return id;
  return `${match[1] === 'a' ? 'A' : Number(match[1])}.${Number(match[2])}`;
}

/** Todas las lecciones en orden, incluidas las de unidades extra. */
export function lessonOrder(list: Unit[]): string[] {
  return list.flatMap((unit) => unit.lecciones);
}

/** Las lecciones de la ruta principal, sin unidades extra (para "Continuar" y los conteos). */
export function mainOrder(list: Unit[]): string[] {
  return list.filter((unit) => !unit.extra).flatMap((unit) => unit.lecciones);
}
