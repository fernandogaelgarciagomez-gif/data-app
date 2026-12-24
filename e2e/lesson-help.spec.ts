import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { BEAT_MS, expect, flatBit, notesOf, onBeat, playAt, tap, tapAll, test, waitForStart } from './support';

// La canción de una lección: Aprender paso a paso de ida y vuelta, y la ayuda tras dos intentos fallidos
// (docs/modulos/05-lecciones.md). La lección 2.4 termina con la Oda a la alegría: paso 11 a mi ritmo y paso 12 con el pulso.
const LESSON = 'u02-l04';
const NOTES = notesOf('public/contenido/partituras/oda-alegria-facil.musicxml');

type LessonFile = { pasos: { tipo: string; partitura?: string }[] };

/** Un alumno que va en el paso `step` de la lección 2.4, por medio de un respaldo. */
async function openAtStep(page: Page, step: number): Promise<void> {
  const { pasos } = JSON.parse(readFileSync(`public/contenido/lecciones/${LESSON}.json`, 'utf-8')) as LessonFile;
  const before = ['u01-l01', 'u01-l02', 'u01-l03', 'u01-l04', 'u02-l01', 'u02-l02', 'u02-l03'];
  const backup = {
    app: 'data',
    version: 1,
    perfil: { nombre: 'Alumno', avatar: 'oso' },
    progreso: before.map((leccionId) => ({ leccionId, completada: true, mejorPrecision: 1, estrellas: 3, intentos: 1, fechaPrimera: Date.now(), fechaUltima: Date.now() })),
    intentos: [],
    logros: [],
    sesiones: [],
    lecciones: [
      {
        leccionId: LESSON,
        avance: {
          firma: pasos.map((item) => (item.partitura ? `${item.tipo}:${item.partitura}` : item.tipo)).join('|'),
          resultados: Object.fromEntries(Array.from({ length: step - 1 }, (_, i) => [i, {}])),
        },
      },
    ],
  };
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  await expect(page.getByRole('button', { name: 'Importar progreso' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'respaldo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText('Progreso importado.')).toBeVisible();
  await page.goto(`/lecciones/${LESSON}`);
  await expect(page.getByText(`Paso ${step} de ${pasos.length}`)).toBeVisible();
}

/** Olvida los clics de la pasada anterior, para que `waitForStart` lea solo los de la que empieza. */
const forgetClicks = (page: Page) => page.evaluate(() => void (window.fakeMidi.sent.length = 0));

const link = (page: Page) => page.getByRole('link', { name: '🎓 Aprender paso a paso' });

test('de la canción de una lección a Aprender paso a paso, y de regreso al mismo paso', async ({ page }) => {
  await flatBit(page);
  await openAtStep(page, 12);
  await link(page).click();
  await expect(page.getByText('La dividí en un nivel')).toBeVisible();
  await page.getByRole('link', { name: '← Lección 2.4' }).click();
  await expect(page.getByText('Paso 12 de 14')).toBeVisible();
  await expect(page).toHaveURL(/\/lecciones\/u02-l04$/);
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeDisabled();

  // Desde un paso ya hecho se regresa a ese, no al que falta
  await page.getByRole('button', { name: '◀ Anterior' }).click();
  await expect(page.getByText('Paso 11 de 14')).toBeVisible();
  await link(page).click();
  await page.getByRole('link', { name: '← Lección 2.4' }).click();
  await expect(page.getByText('Paso 11 de 14')).toBeVisible();

  // No se puede adelantar con la dirección, y en un ejercicio de 4 compases no hace falta la ayuda
  await page.goto(`/lecciones/${LESSON}?paso=14`);
  await expect(page.getByText('Paso 12 de 14')).toBeVisible();
  await page.goto(`/lecciones/${LESSON}?paso=8`);
  await expect(page.getByText('Paso 8 de 14')).toBeVisible();
  await expect(page.getByRole('button', { name: '▶ Empezar' })).toBeEnabled();
  await expect(link(page)).toBeHidden();
});

test('tras dos intentos fallidos ofrece ayuda, y lo que se practica así no aprueba el paso', async ({ page }) => {
  test.setTimeout(240_000);
  await flatBit(page);
  await openAtStep(page, 12);
  const help = page.getByRole('group', { name: 'Ayuda con la pieza' });
  const failed = page.getByRole('region', { name: /Casi/ });
  await expect(page.getByRole('button', { name: '▶ Empezar' })).toBeEnabled();

  for (const attempt of [1, 2]) {
    await forgetClicks(page);
    await page.getByRole('button', { name: attempt === 1 ? '▶ Empezar' : 'Otra vez' }).click();
    const start = await waitForStart(page);
    // Primero todo fuera de lugar (0 %) y luego solo los primeros dos compases: los dos cuentan como intento
    if (attempt === 1) await tap(page, 84);
    else await playAt(page, NOTES.filter((note) => note.startBeats < 8).map((note) => onBeat(note, start)));
    await expect(failed).toBeVisible({ timeout: 60_000 });
    await expect(help).toBeVisible({ visible: attempt === 2 });
  }
  await page.screenshot({ path: '.playwright/ayuda/resultado.png' });
  await expect(help.getByRole('button', { name: 'Más despacio (50 BPM)' })).toBeInViewport({ ratio: 1 });
  await expect(help.getByRole('link', { name: '🎓 Aprender paso a paso' })).toBeVisible();

  const only = help.getByRole('button', { name: /^Solo (el compás|los compases)/ });
  const [from, to = from] = (await only.textContent())!.match(/\d+/g)!.map(Number);
  await forgetClicks(page);
  await only.click();
  await expect(page.getByText('Práctica: no cuenta para el paso')).toBeVisible();
  const beatMs = BEAT_MS / 0.7;
  const start = await waitForStart(page, beatMs);
  const offset = (from - 1) * 4;
  await playAt(page, NOTES.filter((note) => note.startBeats >= offset && note.startBeats < to * 4).map((note) => ({ midi: note.midi, at: start + (note.startBeats - offset) * beatMs })));
  const passed = page.getByRole('region', { name: '¡Lo lograste!' });
  await expect(passed.getByText('100%')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeDisabled();

  await help.getByRole('button', { name: 'Tocar la pieza completa' }).click();
  await expect(page.getByText('Con el pulso · 72 BPM')).toBeVisible();
  await expect(page.getByText('Práctica: no cuenta para el paso')).toBeHidden();
  await forgetClicks(page);
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const last = await waitForStart(page);
  await playAt(page, NOTES.map((note) => onBeat(note, last)));
  await expect(passed).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeEnabled();
});

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1366, height: 768 }]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });
    test('el botón de Aprender paso a paso cabe y deja ver la partitura', async ({ page }) => {
      await flatBit(page);
      await openAtStep(page, 12);
      await expect(link(page)).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.vf-stavenote').first()).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeInViewport({ ratio: 1 });
    });

    test('a mi ritmo, tras dos intentos con errores la ayuda se ve sin desplazarse', async ({ page }) => {
      await flatBit(page);
      await openAtStep(page, 11);
      await expect(page.locator('.vf-stavenote')).toHaveCount(30);
      const result = page.getByRole('region', { name: /Casi/ });
      const help = page.getByRole('group', { name: 'Ayuda con la pieza' });
      for (const attempt of [1, 2]) {
        for (const note of NOTES) {
          // Antes de cada nota, dos equivocadas
          await tapAll(page, [84, 86, note.midi]);
          await page.waitForTimeout(60);
        }
        await expect(result).toBeVisible();
        if (attempt === 2) break;
        await expect(help).toBeHidden();
        await result.getByRole('button', { name: 'Otra vez' }).click();
      }
      await expect(help.getByRole('link', { name: '🎓 Aprender paso a paso' })).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: `.playwright/ayuda/${viewport.width}.png` });
    });
  });
}
