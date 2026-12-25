import type { Page } from '@playwright/test';
import { expect, flatBit, notesOf, tap, test } from './support';

// Repaso del día (docs/modulos/03-practica.md). La Oda a la alegría tiene dos partes: compases 1–4 y 5–8.
const SONG = '/partituras/oda-alegria-facil';
const NOTES = notesOf('public/contenido/partituras/oda-alegria-facil.musicxml');
const inMeasures = (from: number, to: number) => NOTES.filter((note) => note.startBeats >= (from - 1) * 4 && note.startBeats < to * 4);
const SIGNATURE = '1-4-both-memoriaespera-100|5-8-both-memoriaespera-100';
const DAY = 86_400_000;

const button = (page: Page) => page.getByRole('link', { name: /Repaso del día: \d/ });
const settings = (page: Page) => page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: false }, version: 0 })));
const day = (offset: number) => {
  const date = new Date(Date.now() + offset * DAY);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};

/** Toca de memoria las notas; con `wrong`, tres equivocadas antes de cada una. */
async function fromMemory(page: Page, notes: typeof NOTES, wrong = false): Promise<void> {
  await expect(page.getByText(/^Empiezas en: /)).toBeVisible();
  const correct = page.locator('dt', { hasText: 'Correctas' }).locator('+ dd').first();
  for (const [index, note] of notes.entries()) {
    if (wrong) for (const midi of [84, 86, 84]) await tap(page, midi);
    await tap(page, note.midi);
    if (index < notes.length - 1) await expect(correct).toHaveText(String(index + 1));
  }
  await expect(page.getByRole('region', { name: wrong ? /Casi/ : '¡Lo lograste!' })).toBeVisible();
}

/** Las dos partes ya superadas, con sus fechas, y algún compás difícil si se pide. */
async function learned(page: Page, partes: object, hard = false): Promise<void> {
  const attempt = { partituraId: 'oda-alegria-facil', fecha: Date.now(), bpm: 72, modo: 'tiempo', manos: 'both', completa: true, cancion: true, precision: 0.7, estrellas: 1, compases: [0.3, 1, 1, 1, 1, 1, 1, 1] };
  const backup = {
    app: 'data', version: 1, perfil: { nombre: 'Alumno', avatar: 'oso' }, progreso: [], logros: [], sesiones: [], intentos: hard ? [attempt] : [],
    pasoAPaso: [{ partituraId: 'oda-alegria-facil', avance: { signature: SIGNATURE, index: 0, results: { 0: { stars: 3, precision: 1 }, 1: { stars: 3, precision: 1 } } } }],
    repasos: [{ partituraId: 'oda-alegria-facil', partes }],
  };
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  await expect(page.getByRole('button', { name: 'Importar progreso' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'respaldo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText('Progreso importado.')).toBeVisible();
}

test('lo que se aprende de memoria hoy se pide mañana; si sale, vuelve en 3 días', async ({ page }) => {
  test.slow();
  await flatBit(page);
  await settings(page);
  // Con la marca puesta, la app cree que ya es mañana
  await page.addInitScript((ms) => {
    const now = Date.now.bind(Date);
    if (localStorage.getItem('prueba.manana')) Date.now = () => now() + ms;
  }, DAY);
  await page.goto(`${SONG}/leccion`);
  await page.getByRole('region', { name: 'Parte 1' }).getByRole('button', { name: 'De memoria' }).click();
  await fromMemory(page, inMeasures(1, 4));
  await page.goto(SONG);
  await expect(page.getByText(/^Toca: /)).toBeVisible();
  await expect(button(page)).toBeHidden();
  await page.goto(`${SONG}/repaso`);
  await expect(page.getByText('Hoy no te toca repasar esta canción. Te toca mañana.')).toBeVisible();

  await page.evaluate(() => localStorage.setItem('prueba.manana', '1'));
  await page.goto('/');
  await page.getByRole('link', { name: /Repasa de memoria Oda a la alegría/ }).click();
  await expect(page.getByText('Los compases 1–4', { exact: true })).toBeVisible();
  await expect(page.getByText('Te toca hoy.')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await expect(page.getByRole('button', { name: 'Terminar ✓' })).toBeDisabled();
  await fromMemory(page, inMeasures(1, 4));
  await expect(page.getByText('Te toca otra vez en 3 días')).toBeVisible();
  await page.getByRole('button', { name: 'Terminar ✓' }).click();
  await expect(page.getByRole('heading', { name: '¡Todavía te la sabes!' })).toBeVisible();
  await page.getByRole('link', { name: 'Tocar la canción' }).click();
  await expect(page.getByText(/^Toca: /)).toBeVisible();
  await expect(button(page)).toBeHidden();
});

test('lo que no sale vuelve mañana aunque se repita bien, y lo que se salta sigue pendiente', async ({ page }) => {
  test.slow();
  await flatBit(page);
  await settings(page);
  await learned(page, { '1-4': { paso: 2, toca: day(-2) }, '5-8': { paso: 1, toca: day(0) } });
  await page.goto(SONG);
  await expect(button(page)).toHaveAccessibleName('Repaso del día: 2');
  await button(page).click();
  await expect(page.getByText('Te tocaba hace 2 días.')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await fromMemory(page, inMeasures(1, 4), true);
  await expect(page.getByText('Te toca otra vez mañana')).toBeVisible();
  // Repetirla enseguida ya no cambia la fecha
  await page.getByRole('region', { name: /Casi/ }).getByRole('button', { name: /Repetir|Otra vez|Reintentar/ }).click();
  await fromMemory(page, inMeasures(1, 4));
  await expect(page.getByText('Te toca otra vez mañana')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente ▶' }).click();
  await expect(page.getByText('Parte 2 de 2')).toBeVisible();
  await page.getByRole('button', { name: 'Saltar parte' }).click();

  await expect(page.getByRole('heading', { name: 'Lo que no salió te lo vuelvo a pedir mañana.' })).toBeVisible();
  await expect(page.getByText('No salió. Te toca otra vez mañana.')).toBeVisible();
  await expect(page.getByText('No la tocaste: sigue pendiente.')).toBeVisible();
  await page.getByRole('button', { name: 'Repasar lo que falta (1)' }).click();
  await expect(page.getByText('Los compases 5–8', { exact: true })).toBeVisible();
  await expect(page.getByText('Los compases 1–4', { exact: true })).toBeHidden();
});

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1366, height: 768 }]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });
    test('el aviso, la lista y el repaso caben', async ({ page }) => {
      const shot = (name: string) => page.screenshot({ path: `.playwright/repaso/${viewport.width}-${name}.png` });
      await flatBit(page);
      await learned(page, {}, true);
      await page.goto(SONG);
      await expect(button(page)).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('link', { name: /Mis compases difíciles: \d/ })).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.vf-stavenote').first()).toBeInViewport({ ratio: 1 });
      // Los avisos y los botones, en un solo renglón
      const tops = await Promise.all([button(page), page.getByRole('button', { name: 'ℹ Explicación' })].map(async (item) => (await item.boundingBox())!.y));
      expect(Math.abs(tops[0] - tops[1])).toBeLessThan(12);
      await page.waitForTimeout(500);
      await shot('cancion');
      await button(page).click();
      await expect(page.getByRole('button', { name: 'Empezar ▶' })).toBeInViewport({ ratio: 1 });
      await expect(page.getByText('Los compases 5–8', { exact: true })).toBeVisible();
      await page.waitForTimeout(700);
      await shot('lista');
      await page.getByRole('button', { name: 'Empezar ▶' }).click();
      await expect(page.getByText('Compás 1', { exact: true })).toBeVisible();
      await expect(page.getByText('Mi4', { exact: true }).first()).toBeVisible(); // con qué nota empieza
      for (const name of ['◀ Anterior', 'Saltar parte', 'Siguiente ▶']) await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
      await page.waitForTimeout(600);
      await shot('practica');
    });
  });
}
