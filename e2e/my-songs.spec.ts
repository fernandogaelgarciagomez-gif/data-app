import { expect, test } from './support';

const SCORE_FILE = 'public/contenido/partituras/oda-alegria-facil.musicxml';

test('seis pestañas, Ajustes en el engrane y las direcciones viejas llevan a su nuevo lugar', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('navigation', { name: 'Secciones' }).getByRole('link');
  await expect(tabs).toHaveText(['Inicio', 'Lecciones', 'Canciones', 'Ejercicios', 'Metrónomo', 'Progreso']);

  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  await expect(page).toHaveURL(/\/ajustes$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible();

  await page.goto('/herramientas?vista=mp3');
  await expect(page).toHaveURL(/\/partituras\?vista=mp3$/);
  await page.goto('/herramientas?vista=oido');
  await expect(page).toHaveURL(/\/ejercicios\?vista=oido$/);
  await page.goto('/libre');
  await expect(page).toHaveURL(/\/ejercicios\?vista=libre$/);
  await expect(page.getByText('Pentagrama en vivo')).toBeVisible();
});

test('Mis canciones: sin canciones muestra los caminos, y cada canción agregada sale en su tarjeta', async ({ page }) => {
  await page.goto('/partituras?vista=mias');
  await expect(page.getByText('Todavía no tienes canciones')).toBeVisible();

  await page.getByLabel('Elegir archivo de partitura').setInputFiles(SCORE_FILE);
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await page.getByRole('link', { name: '← Mis canciones' }).click();
  await expect(page).toHaveURL(/\/partituras\?vista=mias$/);

  const card = page.locator('[data-cancion]');
  await expect(card).toHaveCount(1);
  await expect(card.getByText('MusicXML', { exact: true })).toBeVisible();
  await expect(card.getByRole('link', { name: '▶ Tocar' })).toBeVisible();

  // El buscador no distingue acentos ni mayúsculas
  await page.getByLabel('Buscar en Mis canciones').fill('ODA');
  await expect(card).toHaveCount(1);
  await page.getByLabel('Buscar en Mis canciones').fill('no existe');
  await expect(page.getByText('Ninguna canción coincide con la búsqueda.')).toBeVisible();
  await page.getByLabel('Buscar en Mis canciones').fill('');

  // Borrar pide confirmar
  await card.getByRole('button', { name: 'Borrar' }).click();
  await card.getByRole('button', { name: 'No' }).click();
  await expect(card).toHaveCount(1);
  await card.getByRole('button', { name: 'Borrar' }).click();
  await card.getByRole('button', { name: '¿Borrar? Sí' }).click();
  await expect(page.getByText('Todavía no tienes canciones')).toBeVisible();
});

test('ninguna pantalla tiene scroll de página', async ({ page }) => {
  for (const path of ['/', '/lecciones', '/lecciones/u01-l01', '/partituras', '/partituras?vista=mias', '/partituras/oda-alegria-facil', '/ejercicios', '/ejercicios?vista=ritmo', '/metronomo', '/progreso', '/ajustes', '/conexion']) {
    await page.goto(path);
    await expect(page.locator('#contenido')).toBeVisible();
    await page.waitForTimeout(400);
    const overflow = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('la práctica: el panel se pliega y se recuerda, y Tamaño agranda las notas que caen', async ({ page }) => {
  await page.addInitScript(() => {
    // Solo la primera vez: al recargar debe quedar lo que se eligió en la página
    if (sessionStorage.getItem('sembrado')) return;
    sessionStorage.setItem('sembrado', 'sí');
    localStorage.setItem('data.ajustes', JSON.stringify({ state: { practiceView: 'cascade' }, version: 0 }));
  });
  await page.goto('/partituras/oda-alegria-facil');
  const panel = page.getByRole('complementary', { name: 'Panel de práctica' });
  await expect(panel).toBeVisible();

  const block = page.locator('[data-cascada] [data-midi]').first();
  await expect(block).toBeVisible();
  const before = (await block.boundingBox())!.height;
  await panel.getByRole('button', { name: 'Notas más grandes' }).click();
  await expect.poll(async () => (await block.boundingBox())!.height).toBeGreaterThan(before);

  await panel.getByRole('button', { name: 'Plegar el panel' }).click();
  await expect(page.getByRole('complementary', { name: 'Panel de práctica plegado' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Panel de práctica plegado' })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir el panel' }).click();
  await expect(page.getByRole('complementary', { name: 'Panel de práctica' })).toBeVisible();
});
