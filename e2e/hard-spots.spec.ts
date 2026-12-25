import type { Page } from '@playwright/test';
import { expect, flatBit, notesOf, playAt, tap, test, waitForStart } from './support';

// Mis compases difíciles (docs/modulos/03-practica.md). La Oda a la alegría tiene 8 compases de 4 tiempos, a 72.
const SONG = '/partituras/oda-alegria-facil';
const NOTES = notesOf('public/contenido/partituras/oda-alegria-facil.musicxml');
const inMeasures = (from: number, to: number) => NOTES.filter((note) => note.startBeats >= (from - 1) * 4 && note.startBeats < to * 4);

const button = (page: Page) => page.getByRole('link', { name: /Mis compases difíciles: \d/ });
const next = (page: Page) => page.getByRole('button', { name: /^(Siguiente ▶|Terminar ✓)$/ });

/** A mi ritmo, con dos notas equivocadas en cada compás de `wrong`. */
async function atMyPace(page: Page, notes: typeof NOTES, wrong: number[] = []): Promise<void> {
  await expect(page.locator('.vf-stavenote')).toHaveCount(NOTES.length);
  await expect(page.getByText(/^Toca: /)).toBeVisible();
  let before = 0;
  for (const note of notes) {
    const measure = Math.floor(note.startBeats / 4) + 1;
    if (wrong.includes(measure) && measure !== before) for (const midi of [84, 86, 84]) await tap(page, midi);
    before = measure;
    await tap(page, note.midi);
    await page.waitForTimeout(60);
  }
  await expect(page.getByRole('region', { name: /¡Lo lograste!|Casi/ })).toBeVisible();
}

async function withPulse(page: Page, from: number, to: number, bpm: number): Promise<void> {
  await expect(page.getByText(`Con el pulso · ${Math.round(bpm)} BPM · compases ${from}–${to}`)).toBeVisible();
  await page.evaluate(() => void (window.fakeMidi.sent.length = 0));
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const beatMs = 60_000 / bpm;
  const start = await waitForStart(page, beatMs);
  await playAt(page, inMeasures(from, to).map((note) => ({ midi: note.midi, at: start + (note.startBeats - (from - 1) * 4) * beatMs })));
  await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toBeVisible({ timeout: 60_000 });
}

/** Un respaldo con intentos de la canción. */
async function withAttempts(page: Page, scores: (number | null)[]): Promise<void> {
  const base = { partituraId: 'oda-alegria-facil', bpm: 72, modo: 'tiempo', manos: 'both', completa: true, cancion: true, precision: 0.7, estrellas: 1 };
  const backup = {
    app: 'data', version: 1, perfil: { nombre: 'Alumno', avatar: 'oso' }, progreso: [], logros: [], sesiones: [],
    // Sin `numeros`, como se guardaban antes del 2026-12-24
    intentos: [{ ...base, fecha: Date.now(), compases: scores }],
  };
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  await expect(page.getByRole('button', { name: 'Importar progreso' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'respaldo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText('Progreso importado.')).toBeVisible();
}

test('fallar un compás lo pone en la lista, y la práctica corta lo saca', async ({ page }) => {
  test.setTimeout(240_000);
  await flatBit(page);
  await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: false }, version: 0 })));
  await page.goto(SONG);
  await expect(page.getByText(/^Toca: /)).toBeVisible();
  await expect(button(page)).toBeHidden();
  await atMyPace(page, NOTES, [5]);
  await expect(button(page)).toHaveAccessibleName('Mis compases difíciles: 1');

  await button(page).click();
  await expect(page.getByText('El compás 5', { exact: true })).toBeVisible();
  await expect(page.getByText('Salió mal la última vez. Tocas los compases 4–6.')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();

  await expect(page.getByText('Paso 1 de 3')).toBeVisible();
  await expect(next(page)).toBeDisabled();
  await atMyPace(page, inMeasures(4, 6));
  await next(page).click();
  await withPulse(page, 4, 6, 50.4);
  await next(page).click();
  await withPulse(page, 4, 6, 72);
  await next(page).click();

  await expect(page.getByRole('heading', { name: '¡Te salieron todos!' })).toBeVisible();
  await page.getByRole('link', { name: 'Tocar la canción' }).click();
  await expect(page.getByText(/^Toca: /)).toBeVisible();
  await expect(button(page)).toBeHidden();
  await page.goto(`${SONG}/dificiles`);
  await expect(page.getByText('No tienes compases difíciles en esta canción.')).toBeVisible();
});

test('saltarse los pasos no saca los compases de la lista', async ({ page }) => {
  await flatBit(page);
  await withAttempts(page, [1, 0.5, 0.4, 1, 1, 1, 0.1, 1]);
  await page.goto(SONG);
  await expect(button(page)).toHaveAccessibleName('Mis compases difíciles: 3');
  await button(page).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'compás' })).toContainText(['El compás 7']);
  await expect(page.getByText('Los compases 2 y 3', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  for (let step = 1; step <= 6; step++) {
    await expect(page.getByText(`Paso ${step} de 6`)).toBeVisible();
    await page.getByRole('button', { name: 'Saltar paso' }).click();
  }
  await expect(page.getByText('Todavía te falta: el compás 7.')).toBeVisible();
  await expect(page.getByText('Todavía te falta: los compases 2 y 3.')).toBeVisible();
  await page.getByRole('button', { name: 'Practicar los que faltan' }).click();
  await expect(page.getByText('Los compases 2 y 3', { exact: true })).toBeVisible();
});

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1366, height: 768 }]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });
    test('el botón, la lista y la práctica caben', async ({ page }) => {
      const shot = (name: string) => page.screenshot({ path: `.playwright/dificiles/${viewport.width}-${name}.png` });
      await flatBit(page);
      await withAttempts(page, [0.3, 0.5, 0.4, 0.2, 1, 1, 0.1, 1]);
      await page.goto(SONG);
      await expect(button(page)).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.vf-stavenote').first()).toBeInViewport({ ratio: 1 });
      await page.waitForTimeout(500);
      await shot('cancion');
      await button(page).click();
      await expect(page.getByText(/Te cuesta más de la mitad/)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Empezar ▶' })).toBeInViewport({ ratio: 1 });
      await page.waitForTimeout(700);
      await shot('lista');
      await page.getByRole('button', { name: 'Empezar ▶' }).click();
      await expect(page.locator('.vf-stavenote')).toHaveCount(NOTES.length);
      for (const name of ['◀ Anterior', 'Saltar paso', 'Siguiente ▶']) await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
      await page.waitForTimeout(600);
      await shot('practica');
    });
  });
}

test('sin 3D, el Bit de repuesto respeta su tamaño y no tapa la nota que toca', async ({ page }) => {
  await flatBit(page);
  await page.goto(SONG);
  const hint = page.getByText(/^Toca: /);
  await expect(hint).toBeVisible();
  const face = page.getByLabel('Panel de práctica').locator('.animate-flotar');
  await expect(face).toBeVisible();
  const [bit, text] = [await face.boundingBox(), await hint.boundingBox()];
  expect(bit!.width).toBeLessThan(56);
  expect(bit!.x + bit!.width).toBeLessThanOrEqual(text!.x);
});
