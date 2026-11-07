// Nombre de una pieza que se crea desde un archivo (MP3 a piano, video a partitura): el alumno lo puede cambiar antes
// de guardar; aquí solo se sugiere uno a partir del nombre del archivo.

export const MAX_TITLE = 80;

/** Palabras que ponen la cámara, WhatsApp o una descarga y no dicen qué pieza es. */
const FILLER = /\b(vid|img|mov|pxl|dsc|video|audio|whatsapp|grabaci[oó]n|recording|at|am|pm|de|del)\b/gi;

/**
 * Nombre sugerido: el del archivo sin extensión, guiones ni guiones bajos. Si el archivo se llama como lo nombra
 * la cámara, WhatsApp o una descarga (puro número, fecha o un código como `1a9dcf79f25a…`), se usa `fallback`.
 */
export function suggestedTitle(fileName: string, fallback: string): string {
  const clean = fileName
    .replace(/\.[^.\s]{1,5}$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const code = /^[0-9a-f]{12,}$/i.test(clean.replace(/\s/g, ''));
  const words = clean.replace(FILLER, ' ').match(/[a-záéíóúüñ]{3,}/gi);
  if (!clean || code || !words) return fallback;
  return clean.length > MAX_TITLE ? clean.slice(0, MAX_TITLE).trimEnd() : clean;
}

/** El nombre con que se guarda: lo que escribió el alumno, o el sugerido si lo dejó vacío. */
export function finalTitle(typed: string, suggested: string): string {
  const clean = typed.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE);
  return clean || suggested;
}
