/** Lo que se espera a un archivo del contenido antes de volver a pedirlo. */
const PATIENCE_MS = 6000;

/**
 * Pide un archivo del contenido (lecciones, partituras). Si la petición se queda sin respuesta, la cancela y la pide una
 * vez más: sin esto, una sola conexión atorada dejaba la pantalla en «Cargando…» para siempre. La segunda vez espera lo
 * que haga falta, para no fallar en una conexión lenta. Los errores del servidor se devuelven tal cual.
 */
export async function fetchContent(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PATIENCE_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (!controller.signal.aborted) throw error;
    return await fetch(url);
  } finally {
    clearTimeout(timer);
  }
}
