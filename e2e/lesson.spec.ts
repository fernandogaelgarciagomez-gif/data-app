import { completeFirstLesson, expect, flatBit, preparePage, tap, test } from './support';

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
  await flatBit(page);
  await completeFirstLesson(page);
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar mi progreso' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^data-progreso-.*\.json$/);
  const backup = await download.path();

  const other = await browser.newContext({ baseURL: new URL(page.url()).origin, locale: 'es-MX', serviceWorkers: 'block' });
  const otherPage = await other.newPage();
  await preparePage(otherPage);
  await flatBit(otherPage);
  await otherPage.goto('/lecciones');
  await expect(otherPage.getByText('0 de 40 lecciones')).toBeVisible();

  await otherPage.goto('/progreso');
  await otherPage.getByRole('tab', { name: 'Respaldo' }).click();
  await expect(otherPage.getByRole('button', { name: 'Importar progreso' })).toBeVisible();
  await otherPage.locator('input[type=file]').setInputFiles(backup);
  await expect(otherPage.getByText('Progreso importado.')).toBeVisible();

  await otherPage.goto('/lecciones');
  await expect(otherPage.getByText('1 de 40 lecciones')).toBeVisible();
  await other.close();
});

test('práctica de hoy: arma el repaso con lo que el alumno ya hizo y marca lo que abre', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Cuando termines tus primeras lecciones, aquí aparecerá cada día un repaso corto hecho para ti.')).toBeVisible();

  // Un alumno que ya leyó en clave de Sol, dejó la lección 1.3 en 2 estrellas y tocó flojo la Oda a la alegría
  const yesterday = Date.now() - 86_400_000;
  const lesson = (leccionId: string, estrellas: number) => ({ leccionId, completada: true, mejorPrecision: 0.9, estrellas, intentos: 1, fechaPrimera: yesterday, fechaUltima: yesterday });
  const backup = {
    app: 'data',
    version: 1,
    perfil: { nombre: 'Alumno', avatar: 'oso' },
    progreso: [lesson('u01-l03', 2), lesson('u02-l02', 3)],
    intentos: [{ partituraId: 'oda-alegria-facil', fecha: yesterday, bpm: 72, modo: 'tiempo', manos: 'both', completa: true, cancion: true, precision: 0.62, estrellas: 1 }],
    logros: [],
    sesiones: [],
  };
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'respaldo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText('Progreso importado.')).toBeVisible();

  await page.getByRole('link', { name: 'Inicio', exact: true }).first().click();
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Práctica de hoy' }) });
  await expect(card.getByText('3 repasos cortos, en este orden. Unos 10 minutos.')).toBeVisible();
  const tasks = card.getByRole('listitem');
  await expect(tasks.nth(0)).toContainText('Lectura: encuentra la nota');
  await expect(tasks.nth(1)).toContainText('Repasa la Lección 1.3: Agudo y grave');
  await expect(tasks.nth(1)).toContainText('La dejaste en 2 de 3 estrellas.');
  await expect(tasks.nth(2)).toContainText('Vuelve a tocar Oda a la alegría (fragmento)');
  await expect(tasks.nth(2)).toContainText('Tu última pasada completa fue de 62 %.');

  // Abrir una tarea lleva a su pantalla y, al volver, queda marcada
  await tasks.nth(0).getByRole('link').click();
  await expect(page).toHaveURL(/\/ejercicios\?vista=lectura$/);
  await page.getByRole('link', { name: 'Inicio', exact: true }).first().click();
  await expect(tasks.nth(0)).toContainText('Ya la abriste hoy.');
  await expect(tasks.nth(1)).not.toContainText('Ya la abriste hoy.');
});
