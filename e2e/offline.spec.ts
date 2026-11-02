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
