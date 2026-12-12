import { expect, notesOf, playAt, tap, test, waitForStart } from './support';

const FOLDER = 'public/contenido/partituras';
const HIGHEST = 96;
const LOWEST = 36;

test('modo exposición: una visita elige, toca solo con el piano y pasa a la siguiente persona, sin tocar el progreso', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Modo exposición' }).click();
  await expect(page.getByRole('heading', { name: 'Principiante' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('button', { name: /^[123]/ })).toHaveCount(9);

  await page.getByRole('button', { name: /Cinco notas/ }).click();
  await expect(page.getByText(/la siguiente te espera/)).toBeVisible();
  await page.waitForTimeout(800);
  await tap(page, 50); // cualquier tecla empieza, y esa no cuenta como error
  await expect(page.getByText('Toca: Do4')).toBeVisible();
  await expect(page.locator('[data-cascada]')).toBeVisible();

  const notes = notesOf(`${FOLDER}/u02-l02-escalera.musicxml`);
  const play = async () => {
    for (const [index, note] of notes.entries()) {
      await expect(page.locator('dt', { hasText: 'Correctas' }).locator('+ dd')).toHaveText(String(index));
      await tap(page, note.midi);
    }
    await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toBeVisible();
    await expect(page.getByText('100%')).toBeVisible();
  };
  await play();

  // La tecla más grave repite; la más aguda deja todo listo para la siguiente persona
  await tap(page, LOWEST);
  await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toHaveCount(0);
  await play();
  await tap(page, HIGHEST);
  await expect(page.getByRole('button', { name: /Registro del puesto: 1 persona, 2 actividades terminadas/ })).toBeVisible();

  await page.getByRole('link', { name: 'Salir' }).click();
  await expect(page.getByText(/0 lecciones completadas · 0 logros/)).toBeVisible();
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Registro del puesto/ }).click();
  await expect(page.getByText('Principiante: 2 · 100 % de precisión promedio')).toBeVisible();
  await page.getByRole('button', { name: 'Borrar registro' }).click();
  await page.getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(page.getByRole('button', { name: /Registro del puesto: 0 personas/ })).toBeVisible();
});

test('modo exposición: en Difícil el conteo empieza solo y se califica con metrónomo', async ({ page }) => {
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /El son de Bit/ }).click();
  await expect(page.getByText(/a 56 por minuto/)).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  const start = await waitForStart(page, 60000 / 56);
  await playAt(page, [{ midi: 60, at: start }]);
  await expect(page.getByRole('region', { name: '¡Buen intento!' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Probar otra' }).click();
  await expect(page.getByRole('heading', { name: 'Difícil' })).toBeVisible();
});

test('modo exposición: si nadie toca, vuelve solo al inicio', async ({ page }) => {
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Minueto en Sol/ }).click();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await expect(page.getByText('Toca: Re5')).toBeVisible();
  await expect(page.getByText(/¿Sigues ahí\?/)).toBeVisible({ timeout: 50_000 });
  await expect(page.getByRole('heading', { name: 'Intermedio' })).toBeVisible({ timeout: 20_000 });
});
