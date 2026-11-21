import type { Page } from '@playwright/test';
import { BEAT_MS, expect, notesOf, onBeat, playAt, test, waitForStart } from './support';

const SCORE = 'public/contenido/partituras/oda-alegria-facil.musicxml';
const play = playAt;

const results = (page: Page) => page.getByRole('region', { name: /Lo lograste|Casi/ });
const stat = (page: Page, label: string) => results(page).locator('dt', { hasText: label }).locator('+ dd');

async function openInTimedMode(page: Page): Promise<void> {
  await page.goto('/partituras/oda-alegria-facil');
  await expect(page.locator('.vf-stavenote')).toHaveCount(30);
  await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
  await expect(page.getByRole('button', { name: '▶ Empezar' })).toBeEnabled();
}

test('tocar con metrónomo: califica cada nota y muestra el resultado por compás', async ({ page }) => {
  const notes = notesOf(SCORE);
  await openInTimedMode(page);
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const start = await waitForStart(page);

  await play(
    page,
    notes.flatMap((note, index) => {
      if (index === 5) return [onBeat(note, start, 180)]; // tarde, dentro de la ventana
      if (index === 10) return [{ ...onBeat(note, start), midi: note.midi + 1 }]; // nota equivocada
      if (index === 15) return []; // omitida
      if (index === 20) return [onBeat(note, start), onBeat(note, start, BEAT_MS / 2)]; // una de más, lejos de cualquier nota
      return [onBeat(note, start)];
    }),
  );

  const panel = page.getByRole('region', { name: '¡Lo lograste!' });
  await expect(panel).toBeVisible({ timeout: 60_000 });
  await expect(stat(page, 'A tiempo')).toHaveText('27');
  await expect(stat(page, 'Fuera de tiempo')).toHaveText('1');
  await expect(stat(page, 'Equivocadas')).toHaveText('1');
  await expect(stat(page, 'Omitidas')).toHaveText('1');
  await expect(stat(page, 'Extra')).toHaveText('1');
  // (27 + 1 × 0.5 − 1 × 0.25) / 30
  await expect(panel.getByText('91%')).toBeVisible();
  await expect(panel.getByLabel('2 de 3 estrellas')).toBeVisible();
  await expect(panel.getByText('Primer intento guardado')).toBeVisible();

  await expect(panel.getByTitle('Compás 1: 100 %')).toBeVisible();
  await expect(panel.getByTitle('Compás 2: 88 %')).toBeVisible();
  await expect(panel.getByTitle('Compás 3: 75 %')).toBeVisible();
  await expect(panel.getByTitle('Compás 5: 75 %')).toBeVisible();
  await expect(panel.getByTitle('Compás 6: 100 %')).toBeVisible();

  // Escuchar la pasada: suena lo que se tocó (con la nota equivocada), y luego cómo va la partitura
  const sounded = (from: number) =>
    page.evaluate((start) => window.fakeMidi.sent.slice(start).filter(({ bytes }) => bytes[0] === 0x90 && bytes[2] > 0).map(({ bytes }) => bytes[1]), from);
  const sentBefore = await page.evaluate(() => window.fakeMidi.sent.length);
  await panel.getByRole('button', { name: '▶ Mi pasada' }).click();
  await expect(panel.getByRole('button', { name: '■ Detener' })).toBeVisible();
  await expect.poll(() => sounded(sentBefore), { timeout: 20_000 }).toEqual(expect.arrayContaining([notes[10].midi + 1]));
  expect((await sounded(sentBefore)).slice(0, 5)).toEqual(notes.slice(0, 5).map((note) => note.midi));
  await panel.getByRole('button', { name: '■ Detener' }).click();
  await expect(panel.getByRole('button', { name: '▶ Mi pasada' })).toBeVisible();

  const sentAfter = await page.evaluate(() => window.fakeMidi.sent.length);
  await panel.getByRole('button', { name: '▶ Cómo va' }).click();
  await expect.poll(() => sounded(sentAfter), { timeout: 20_000 }).toEqual(expect.arrayContaining([notes[10].midi]));
  expect(await sounded(sentAfter)).not.toContain(notes[10].midi + 1);
});

test('una pasada sin tocar nada no aprueba, y se compara con el intento guardado', async ({ page }) => {
  const notes = notesOf(SCORE);
  await openInTimedMode(page);
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const start = await waitForStart(page);
  await play(page, notes.map((note) => onBeat(note, start)));

  const passed = page.getByRole('region', { name: '¡Lo lograste!' });
  await expect(passed).toBeVisible({ timeout: 60_000 });
  await expect(passed.getByLabel('3 de 3 estrellas')).toBeVisible();

  await page.getByRole('button', { name: '▶ Empezar' }).click();
  await expect(page.getByText(/Prepárate/)).toBeVisible();
  const failed = page.getByRole('region', { name: 'Casi. Vamos otra vez, sin prisa.' });
  await expect(failed).toBeVisible({ timeout: 60_000 });
  await expect(stat(page, 'Omitidas')).toHaveText('30');
  await expect(failed.getByLabel('0 de 3 estrellas')).toBeVisible();
  await expect(failed.getByText('Tu mejor: 100 %')).toBeVisible();
});

test('la latencia calibrada se descuenta de cada nota', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { latencyMs: 180 }, version: 0 })));
  const notes = notesOf(SCORE);
  await openInTimedMode(page);
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const start = await waitForStart(page);

  // Sin calibrar, 180 ms tarde sería "fuera de tiempo" en todas
  await play(page, notes.map((note) => onBeat(note, start, 180)));

  const panel = page.getByRole('region', { name: '¡Lo lograste!' });
  await expect(panel).toBeVisible({ timeout: 60_000 });
  await expect(stat(page, 'A tiempo')).toHaveText('30');
  await expect(stat(page, 'Fuera de tiempo')).toHaveText('0');
  await expect(panel.getByLabel('3 de 3 estrellas')).toBeVisible();
});

test('detenerse en el conteo no califica nada', async ({ page }) => {
  await openInTimedMode(page);
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  await expect(page.getByText(/Prepárate/)).toBeVisible();

  await page.getByRole('button', { name: '⏹ Detener' }).click();
  await expect(page.getByRole('button', { name: '▶ Empezar' })).toBeVisible();
  await expect(page.getByText(/Prepárate/)).toHaveCount(0);
  await expect(results(page)).toHaveCount(0);
});
