// Cliente del servidor de partituras (OMR: PDF → MusicXML), docs/06-modelo-de-datos.md, "API del servidor".
// El servidor vive en la carpeta servidor/; la app solo lo usa si VITE_SERVIDOR_URL está configurada.
import { UserError } from '../errors';


export type OmrStatus = { estado: 'en_cola' | 'procesando' | 'listo' | 'error'; progreso: number; mensaje?: string };
export type OmrResult = { musicxml: string; /** Confianza por compás, 0–1. */ confianza: number[] };

export const MAX_PAGES = 10;

function baseUrl(): string | null {
  const url = (import.meta.env.VITE_SERVIDOR_URL as string | undefined)?.trim();
  return url ? url.replace(/\/$/, '') : null;
}

export function omrAvailable(): boolean {
  return baseUrl() !== null;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const base = baseUrl();
  if (!base) throw new UserError('El servidor de partituras no está configurado.');
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, init);
  } catch {
    throw new UserError('No se pudo conectar con el servidor de partituras. Revisa que esté encendido.');
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new UserError(detail?.detail ?? `El servidor respondió con un error (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export function omrHealth(): Promise<{ ok: boolean; audiveris?: string }> {
  return request('/salud');
}

/** "1-3, 5" → [1, 2, 3, 5]. Vacío = todas. Lanza un error si el texto no se entiende. */
export function parsePages(text: string, max = MAX_PAGES): number[] {
  const pages = new Set<number>();
  for (const part of text.split(',').map((item) => item.trim()).filter(Boolean)) {
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    const single = /^(\d+)$/.exec(part);
    if (range) {
      const [from, to] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b);
      for (let page = from; page <= to; page++) pages.add(page);
    } else if (single) pages.add(Number(single[1]));
    else throw new UserError(`No entiendo "${part}". Escribe páginas como 1-3, 5.`);
  }
  const list = [...pages].filter((page) => page > 0).sort((a, b) => a - b);
  if (list.length > max) throw new UserError(`Máximo ${max} páginas por partitura.`);
  return list;
}

export async function submitPdf(file: File, pages: number[]): Promise<string> {
  const form = new FormData();
  form.append('archivo', file);
  form.append('paginas', pages.join(','));
  const { tareaId } = await request<{ tareaId: string }>('/omr', { method: 'POST', body: form });
  return tareaId;
}

export function omrStatus(taskId: string): Promise<OmrStatus> {
  return request(`/estado/${encodeURIComponent(taskId)}`);
}

export function omrResult(taskId: string): Promise<OmrResult> {
  return request(`/resultado/${encodeURIComponent(taskId)}`);
}
