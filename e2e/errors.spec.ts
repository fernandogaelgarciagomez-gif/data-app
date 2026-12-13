import { test as base } from '@playwright/test';
import { expect, preparePage, test } from './support';

// Sin la prueba de support.ts: aquí el error no atrapado es justo lo que se espera
base('si el archivo de una pantalla ya no está en el servidor, avisa y el resto de la app sigue viva', async ({ page }) => {
  const errors = await preparePage(page);
  await page.route('**/assets/FreePlayScreen-*.js', (route) => route.abort());

  await page.goto('/');
  await page.getByRole('link', { name: 'Ejercicios', exact: true }).first().click();
  await page.getByRole('tab', { name: 'Tocar libre' }).click();

  // El aviso de activar el sonido también es una alerta y puede salir al mismo tiempo
  const notice = page.getByRole('alert').filter({ hasText: 'Esta pantalla no se pudo descargar' });
  await expect(notice).toBeVisible();
  await expect(notice.getByRole('button', { name: 'Recargar la página' })).toBeVisible();
  await expect(notice.getByRole('button', { name: 'Intentar otra vez' })).toHaveCount(0);
  await expect(page).toHaveTitle('Ejercicios · Data Piano');
  expect(errors.join('\n')).toMatch(/dynamically imported module/);

  // Las pestañas siguen funcionando y el aviso no se queda en la otra pantalla
  await page.getByRole('link', { name: 'Ajustes', exact: true }).first().click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible();
  await expect(page).toHaveTitle('Ajustes · Data Piano');

  // Con el archivo otra vez en el servidor, recargar abre la pantalla
  await page.unroute('**/assets/FreePlayScreen-*.js');
  await page.goBack();
  await page.getByRole('button', { name: 'Recargar la página' }).click();
  await expect(page.getByText('Pentagrama en vivo')).toBeVisible();
});

test('un respaldo que no sirve se rechaza diciendo por qué, en español', async ({ page }) => {
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  const input = page.locator('input[type="file"]');

  await input.setInputFiles({ name: 'foto.json', mimeType: 'application/json', buffer: Buffer.from('esto no es un respaldo') });
  await expect(page.getByText('El archivo no es un respaldo de Data Piano.')).toBeVisible();

  const cut = JSON.stringify({ app: 'data', version: 1, progreso: [] });
  await input.setInputFiles({ name: 'cortado.json', mimeType: 'application/json', buffer: Buffer.from(cut) });
  await expect(page.getByText('El respaldo está incompleto o dañado. Tu progreso no cambió.')).toBeVisible();
});

test('con el teclado de la computadora, lo primero es Saltar al contenido, que brinca las pestañas', async ({ page }) => {
  await page.goto('/ajustes');
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('button', { name: 'Saltar al contenido' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#contenido')).toBeFocused();
});

test('con internet lento la partitura tarda, pero abre', async ({ page }) => {
  // OSMD abandonaba a los 5 segundos: la partitura se pide aparte, sin ese límite
  await page.route('**/partituras/oda-alegria-facil.musicxml', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 8000));
    await route.continue().catch(() => undefined);
  });
  await page.goto('/partituras/oda-alegria-facil');
  await expect(page.getByText('Toca:')).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText('No se pudo abrir la partitura.')).toHaveCount(0);
});
