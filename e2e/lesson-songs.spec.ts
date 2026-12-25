import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, flatBit, openAtStep, playAt, test, waitForStart, walkWithCascade, type ScoreNote } from './support';

// Las canciones de las lecciones: cada mano, las dos juntas, despacio y a su velocidad (docs/modulos/05-lecciones.md)

type LessonStep = { tipo: string; partitura?: string; manos?: string; modo?: string };
const steps = (lesson: string) => (JSON.parse(readFileSync(`public/contenido/lecciones/${lesson}.json`, 'utf-8')) as { pasos: LessonStep[] }).pasos;

const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Todas las notas de una partitura a dos manos sin repeticiones ni ligaduras. */
function bothHands(file: string): ScoreNote[] {
  const xml = readFileSync(`public/contenido/partituras/${file}`, 'utf-8');
  expect(xml).not.toMatch(/<tie |<repeat |<alter>/);
  const divisions = Number(/<divisions>(\d+)</.exec(xml)![1]);
  const notes: ScoreNote[] = [];
  let at = 0;
  let onset = 0;
  for (const [item] of xml.matchAll(/<note>.*?<\/note>|<backup>.*?<\/backup>/gs)) {
    const duration = Number(/<duration>(\d+)</.exec(item)![1]);
    if (item.startsWith('<backup>')) {
      at -= duration;
      continue;
    }
    if (!item.includes('<chord')) {
      onset = at;
      at += duration;
    }
    const pitch = /<step>([A-G])<\/step>\s*<octave>(\d)</.exec(item);
    if (pitch) notes.push({ midi: (Number(pitch[2]) + 1) * 12 + PITCH[pitch[1]], startBeats: onset / divisions });
  }
  return notes.sort((a, b) => a.startBeats - b.startBeats);
}

/** Con las notas que caen, para que `walkWithCascade` sepa qué tocar. */
const useCascade = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: false, practiceView: 'cascade' }, version: 0 })));

const next = (page: Page) => page.getByRole('button', { name: 'Siguiente ▶' });
const skip = (page: Page) => page.getByRole('button', { name: 'Saltar paso' });

async function walk(page: Page): Promise<void> {
  await expect(page.locator('[data-cascada] [data-own="true"]').first()).toBeVisible();
  expect((await walkWithCascade(page)).stuck).toBeNull();
  await expect(page.getByText('100%')).toBeVisible();
  await expect(page.getByText('✓ Superado')).toBeVisible();
}

test('Martinillo: se saltan pasos, los demás no, y lo saltado no baja las estrellas', async ({ page }) => {
  await flatBit(page);
  await useCascade(page);
  await openAtStep(page, 'u04-l04', 12);
  await expect(page.getByText('solo la mano derecha')).toBeVisible();
  await expect(next(page)).toBeDisabled();
  await skip(page).click();

  await expect(page.getByText('solo la mano izquierda')).toBeVisible();
  await walk(page);
  await expect(skip(page)).toBeHidden();
  // Lo saltado se recuerda al volver
  await page.reload();
  await expect(page.getByText('Paso 14 de 18')).toBeVisible();

  // Las dos juntas no se salta
  await expect(page.getByText(/solo la mano/)).toBeHidden();
  await expect(skip(page)).toBeHidden();
  await walk(page);
  await next(page).click();

  await expect(page.getByText('despacio, a 60 BPM')).toBeVisible();
  await expect(page.getByRole('link', { name: '🎓 Aprender paso a paso' })).toBeVisible();
  const notes = bothHands('martinillo.musicxml');
  const play = async (bpm: number) => {
    const beatMs = 60_000 / bpm;
    await expect(page.getByText(`Con el pulso · ${bpm} BPM`)).toBeVisible();
    await page.evaluate(() => void (window.fakeMidi.sent.length = 0));
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    const start = await waitForStart(page, beatMs);
    await playAt(page, notes.map((note) => ({ midi: note.midi, at: start + note.startBeats * beatMs })));
    await expect(page.getByText('✓ Superado')).toBeVisible({ timeout: 90_000 });
    await expect(page.getByText('100%')).toBeVisible();
    await next(page).click();
  };
  await play(60);
  await expect(page.getByText('Paso 16 de 18')).toBeVisible();
  await expect(skip(page)).toBeHidden();
  await play(80);
  await next(page).click();
  await page.getByRole('button', { name: 'Terminar lección ✓' }).click();
  await expect(page.getByRole('heading', { name: '¡Terminaste Manos juntas!' })).toBeVisible();
  await expect(page.getByLabel('3 de 3 estrellas')).toBeVisible();
});

for (const lesson of ['u03-l04', 'u04-l04', 'u07-l04', 'u09-l04', 'u10-l04', 'ua-l05']) {
  test(`${lesson}: cada mano sola y las dos juntas se pueden tocar completas`, async ({ page }) => {
    await flatBit(page);
    await useCascade(page);
    const list = steps(lesson);
    const song = list.findIndex((step) => step.tipo === 'cancion');
    await openAtStep(page, lesson, song - 3);
    for (const hint of ['solo la mano derecha', 'solo la mano izquierda', null]) {
      if (hint) await expect(page.getByText(hint)).toBeVisible();
      await walk(page);
      await next(page).click();
    }
    await expect(page.getByText(/despacio, a \d+ BPM/)).toBeVisible();
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test.describe(`celular ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });
    test('Saltar paso cabe junto a Siguiente, y se ve la barra de pasos', async ({ page }) => {
      await flatBit(page);
      await openAtStep(page, 'u04-l04', 12);
      for (const button of [page.getByRole('button', { name: '◀ Anterior' }), skip(page), next(page)]) await expect(button).toBeInViewport({ ratio: 1 });
      const [left, right] = [await skip(page).boundingBox(), await next(page).boundingBox()];
      expect(Math.abs(left!.y - right!.y)).toBeLessThan(2);
      expect((await page.getByRole('button', { name: 'Paso 1', exact: true }).boundingBox())!.width).toBeGreaterThan(3);
      await expect(page.locator('.vf-stavenote').first()).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: `.playwright/canciones/${viewport.width}.png` });
    });
  });
}
