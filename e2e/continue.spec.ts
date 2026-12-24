import { expect, tap, test } from './support';

// Continuar donde te quedaste, favoritas y recientes, y pantalla completa (docs/18-backlog.md, etapa 3)

test('una lección a medias sigue en el paso que falta, y se puede empezar de nuevo', async ({ page }) => {
  await page.goto('/lecciones/u01-l01');
  await page.getByRole('button', { name: 'Siguiente ▶' }).click();
  await expect(page.getByText('Toca cualquier tecla.')).toBeVisible();
  await tap(page, 60);
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeEnabled();

  await page.goto('/');
  await expect(page.getByText('Vas en el paso 3 de 10')).toBeVisible();
  await page.getByRole('link', { name: 'Continuar: Lección 1.1, paso 3 →' }).click();
  await expect(page.getByText('Paso 3 de 10')).toBeVisible();
  // Los pasos hechos se pueden volver a ver
  await page.getByRole('button', { name: '◀ Anterior' }).click();
  await expect(page.getByText('Toca cualquier tecla.')).toBeVisible();

  await page.getByRole('button', { name: '↺ Desde el principio' }).click();
  await expect(page.getByText('Paso 1 de 10')).toBeVisible();
  await page.goto('/lecciones/u01-l01');
  await expect(page.getByRole('button', { name: '↺ Desde el principio' })).toBeHidden();
});

test('Biblioteca: buscar, marcar favoritas y volver a las recientes', async ({ page }) => {
  await page.goto('/partituras');
  const search = page.getByLabel('Buscar en la Biblioteca');
  await expect(page.getByRole('heading', { name: 'Recientes' })).toBeHidden();
  await search.fill('beethoven');
  await expect(page.getByRole('heading', { level: 3, name: /Oda a la alegría/ }).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Martinillo' })).toBeHidden();
  await search.fill('MARTINILLO');
  const star = page.getByRole('button', { name: 'Favorita: Martinillo' });
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: /Martinillo/ }).click();
  // La Biblioteca sigue en pantalla mientras carga la canción
  await expect(page.getByRole('heading', { level: 1, name: 'Martinillo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Favorita: Martinillo' })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/partituras');
  await expect(page.getByRole('region', { name: 'Recientes' }).getByRole('link', { name: 'Martinillo' })).toBeVisible();
  await page.getByRole('button', { name: '★ Favoritas' }).click();
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(1);
  await page.getByRole('button', { name: 'Favorita: Martinillo' }).click();
  await expect(page.getByText('Todavía no tienes favoritas aquí. Márcalas con ☆.')).toBeVisible();
});

test('pantalla completa se queda al pasar a Aprender paso a paso y se quita al salir de practicar', async ({ page }) => {
  await page.goto('/partituras/martinillo');
  const isFull = () => page.evaluate(() => document.fullscreenElement !== null);
  await page.getByRole('button', { name: 'Pantalla completa', exact: true }).click();
  await expect.poll(isFull).toBe(true);
  await page.getByRole('link', { name: '🎓 Aprender paso a paso' }).click();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await expect(page.getByRole('button', { name: 'Salir de pantalla completa' })).toBeVisible();
  expect(await isFull()).toBe(true);
  await page.getByRole('link', { name: '← Martinillo' }).click();
  await page.getByRole('link', { name: '← Canciones' }).click();
  await expect.poll(isFull).toBe(false);
});

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test.describe(`celular ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true });
    test('los botones nuevos caben a lo ancho', async ({ page }) => {
      for (const path of ['/partituras', '/partituras/martinillo', '/lecciones/u01-l01', '/ejercicios?vista=libre']) {
        await page.goto(path);
        await expect(page.getByRole('button', { name: path === '/partituras' ? 'Favorita: Martinillo' : 'Pantalla completa', exact: true })).toBeVisible();
        const over = await page.evaluate(() => [...document.querySelectorAll('main header *, main input')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length);
        expect(over, path).toBe(0);
        await page.screenshot({ path: `.playwright/etapa3/${viewport.width}${path.replaceAll(/\W+/g, '-')}.png` });
      }
    });
  });
}
