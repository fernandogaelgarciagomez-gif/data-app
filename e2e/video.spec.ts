import { readFileSync } from 'node:fs';
import { expect, test } from './support';

// Un teclado dibujado (Do3 a Mi5) con la escala de Do en negras a 120 BPM, en bloques verdes que caen.
// Es una grabación fija: grabarla en cada corrida daba un video trabado con la computadora ocupada, y se leían notas
// de más. Se vuelve a grabar con e2e/fixtures/grabar-escala.mjs.
const VIDEO = readFileSync(new URL('./fixtures/escala-cascada.webm', import.meta.url));

test('video a partitura: lee un video de notas que caen, encuentra el teclado y guarda la partitura', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/partituras?vista=video');
  await page.locator('input[type="file"]').setInputFiles({ name: 'escala-cascada.webm', mimeType: 'video/webm', buffer: VIDEO });
  await page.getByRole('button', { name: 'Leer el video' }).click();
  await expect(page.getByRole('heading', { name: 'Lo que se leyó' })).toBeVisible({ timeout: 120_000 });

  // El teclado dibujado: de Do3 a Mi5, con el Do central marcado
  await expect(page.getByRole('img', { name: /Teclado encontrado en el video, de Do3 a/ })).toBeVisible();
  await expect(page.getByText('El punto rosa es el Do central (Do4).', { exact: false })).toBeVisible();
  // Los bloques verdes caen: las notas salen de ellos, y con un solo color las manos van por altura
  await expect(page.getByText('Las notas salen de los bloques que caen', { exact: false })).toBeVisible();
  await expect(page.getByText('Las manos se reparten por altura', { exact: false })).toBeVisible();
  await expect(page.locator('dt', { hasText: 'Tonalidad' }).locator('+ dd')).toHaveText('Do mayor');
  await expect(page.locator('dt', { hasText: 'Notas' }).locator('+ dd')).toHaveText('8');

  // Subir una octava no cambia la tonalidad ni las notas
  await page.getByRole('button', { name: 'Subir una octava' }).click();
  await expect(page.getByText('+1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Bajar una octava' }).click();

  // El tempo se pasa a la mitad con un clic y el compás se puede elegir
  await page.getByRole('button', { name: 'Tempo a la mitad' }).click();
  await expect(page.locator('dt', { hasText: 'Tempo' }).locator('+ dd')).toHaveText(/^(59|60|61) BPM$/);
  await page.getByRole('button', { name: '3/4', exact: true }).click();
  await expect(page.locator('dt', { hasText: 'Duración' }).locator('+ dd')).toContainText('compases de 3/4');
  await expect(page.locator('dt', { hasText: 'Notas' }).locator('+ dd')).toHaveText('8');

  // El nombre sugerido sale del archivo, y se puede cambiar antes de guardar
  const title = page.getByRole('textbox', { name: 'Nombre de la pieza' });
  await expect(title).toHaveValue('escala cascada');
  await title.fill('Mi escala que cae');

  // De aquí se puede ir directo a corregir sobre las notas que caen
  await page.getByRole('button', { name: 'Guardar y corregir en notas que caen' }).click();
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+\/editar$/);
  await expect(page.locator('[data-nota]')).toHaveCount(8);
  await page.getByRole('link', { name: '← Partitura' }).click();
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await expect(page.getByText(/Importada de un video/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mi escala que cae' })).toBeVisible();
});
