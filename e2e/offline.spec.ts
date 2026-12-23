import { expect, test } from '@playwright/test';

// Sin los apoyos de support.ts: con page.route, Playwright hace que las peticiones se salten el service worker.
test.use({ serviceWorkers: 'allow' });

test('una vez abierta con internet, funciona sin internet', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state), { timeout: 60_000 })
    .toBe('activated');

  await context.setOffline(true);

  await page.goto('/lecciones');
  await expect(page.getByText('0 de 40 lecciones')).toBeVisible();

  await page.goto('/lecciones/u01-l01');
  await expect(page.getByRole('heading', { name: /Lección 1\.1/ })).toBeVisible();

  await page.goto('/partituras/oda-alegria-facil');
  await expect(page.locator('.vf-stavenote')).toHaveCount(30);

  expect(errors, 'errores no atrapados en la página').toEqual([]);
});

test('MP3 a piano no se guarda desde la primera visita, y con el botón de Ajustes queda para usarlo sin internet', async ({ page, context }) => {
  await page.goto('/');
  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state), { timeout: 60_000 })
    .toBe('activated');
  await page.goto('/ajustes?vista=sin-internet');
  const files = await page.evaluate(async () => (await (await fetch('/mp3-a-piano.json')).json()) as string[]);
  expect(files).toHaveLength(3);
  const saved = () => page.evaluate(async (list) => (await Promise.all(list.map((file) => caches.match(file, { ignoreVary: true })))).filter(Boolean).length, files);
  expect(await saved()).toBe(0);

  await page.getByRole('button', { name: 'Guardar MP3 a piano' }).click();
  await expect(page.getByText('guardado: convierte audios sin internet')).toBeVisible();
  expect(await saved()).toBe(3);

  await context.setOffline(true);
  const loads = await page.evaluate(async (list) => {
    const engine = (await import(/* @vite-ignore */ list.find((file) => file.endsWith('.js'))!)) as Record<string, unknown>;
    const model = await fetch(list.find((file) => file.endsWith('.json'))!);
    return { engine: Object.keys(engine).length > 0, model: model.ok };
  }, files);
  expect(loads).toEqual({ engine: true, model: true });
});
