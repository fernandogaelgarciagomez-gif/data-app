import { completeFirstLesson, expect, preparePage, tap, test } from './support';

test('de Inicio a terminar la lección 1.1, y el avance se queda guardado', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Empezar la Lección 1.1' })).toBeVisible();

  await completeFirstLesson(page);
  await expect(page.getByLabel(/de 3 estrellas/)).toBeVisible();

  await page.getByRole('button', { name: 'Volver a las lecciones' }).click();
  await expect(page.getByText('1 de 40 lecciones')).toBeVisible();

  await page.reload();
  await expect(page.getByText('1 de 40 lecciones')).toBeVisible();

  await page.goto('/lecciones/u01-l02');
  await expect(page.getByRole('heading', { name: /Lección 1\.2/ })).toBeVisible();
  await page.goto('/lecciones/u01-l03');
  await expect(page.getByText('Esta lección todavía tiene candado.')).toBeVisible();
});

test('una nota del acompañamiento no aprueba un paso', async ({ page }) => {
  await page.goto('/lecciones/u01-l01');
  await page.getByRole('button', { name: 'Siguiente ▶' }).click();
  await expect(page.getByText('Toca cualquier tecla.')).toBeVisible();

  await tap(page, 38, { channel: 10 });
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeDisabled();

  await tap(page, 60);
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeEnabled();
});

test('el respaldo lleva el progreso a otro navegador', async ({ page, browser }) => {
  await completeFirstLesson(page);
  await page.goto('/progreso');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar mi progreso' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^data-progreso-.*\.json$/);
  const backup = await download.path();

  const other = await browser.newContext({ baseURL: new URL(page.url()).origin, locale: 'es-MX', serviceWorkers: 'block' });
  const otherPage = await other.newPage();
  await preparePage(otherPage);
  await otherPage.goto('/lecciones');
  await expect(otherPage.getByText('0 de 40 lecciones')).toBeVisible();

  await otherPage.goto('/progreso');
  await expect(otherPage.getByRole('button', { name: 'Importar progreso' })).toBeVisible();
  await otherPage.locator('input[type=file]').setInputFiles(backup);
  await expect(otherPage.getByText('Progreso importado.')).toBeVisible();

  await otherPage.goto('/lecciones');
  await expect(otherPage.getByText('1 de 40 lecciones')).toBeVisible();
  await other.close();
});
