/** Corre `task` cuando el navegador no esté ocupado, y a más tardar en `timeout` ms. Devuelve cómo cancelarlo. */
export function whenIdle(task: () => void, timeout = 2000): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  // Safari no tiene requestIdleCallback
  const id = window.setTimeout(task, 200);
  return () => window.clearTimeout(id);
}
