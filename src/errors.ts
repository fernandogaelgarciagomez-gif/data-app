// Los mensajes de error que ve el alumno (docs/17-entorno-de-desarrollo.md).

/**
 * Un error cuyo mensaje está escrito para el alumno: en español y diciendo qué hacer.
 * Lo que la app rechaza a propósito (un archivo muy grande, un respaldo dañado) se lanza con esta clase.
 */
export class UserError extends Error {
  override name = 'UserError';
}

/** El navegador se quedó sin espacio para guardar (IndexedDB o caché). Dexie conserva el nombre del error. */
function isOutOfSpace(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { name, inner } = error as { name?: unknown; inner?: unknown };
  return name === 'QuotaExceededError' || (inner !== undefined && isOutOfSpace(inner));
}

/**
 * Lo que se le muestra al alumno cuando algo falla. Solo los `UserError` enseñan su propio mensaje:
 * lo demás viene del navegador o de una biblioteca, en inglés y sin decir qué hacer, así que se cambia
 * por `fallback` y el error completo queda en la consola.
 */
export function userMessage(error: unknown, fallback: string): string {
  if (error instanceof UserError) return error.message;
  console.error(fallback, error);
  if (isOutOfSpace(error)) return 'No queda espacio en este navegador para guardar. Borra partituras que ya no uses e inténtalo otra vez.';
  return fallback;
}
