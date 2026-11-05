import type { Page } from '@playwright/test';
import { expect, notesOf, playAt, test, waitForStart, type ScoreNote } from './support';

// La Oda a la alegría (72 BPM, 8 compases, una mano): dos tramos de 4 compases (16 negras cada uno)
const SCORE = 'public/contenido/partituras/oda-alegria-facil.musicxml';
const TEMPO = 72;
const SECTION_BEATS = 16;

const step = (page: Page, number: number) => expect(page.getByText(`Paso ${number} de 6`)).toBeVisible();

/** Toca perfecto las notas del tramo que empieza en `offsetBeats`, a `speed` % del tempo. */
async function playSection(page: Page, notes: ScoreNote[], offsetBeats: number, speed: number): Promise<void> {
  const beatMs = 60000 / ((TEMPO * speed) / 100);
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const start = await waitForStart(page, beatMs);
  const section = notes.filter((note) => note.startBeats >= offsetBeats && note.startBeats < offsetBeats + SECTION_BEATS);
  await playAt(page, section.map((note) => ({ midi: note.midi, at: start + (note.startBeats - offsetBeats) * beatMs })));
  await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toBeVisible({ timeout: 60_000 });
}

test('lección automática: un tramo despacio, aprobado, avanza y se recuerda al volver', async ({ page }) => {
  await page.goto('/partituras/oda-alegria-facil');
  await page.getByRole('link', { name: '🎓 Lección automática' }).click();
  await expect(page.getByText('La dividí en 2 tramos')).toBeVisible();
  await expect(page.getByText('Tramo 1: compases 1–4')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();

  await step(page, 1);
  await expect(page.getByText('Tiempo · 43 BPM · compases 1–4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeDisabled();
  await playSection(page, notesOf(SCORE), 0, 60);

  await expect(page.getByText('✓ Superado')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente ▶' }).click();
  await step(page, 2);
  await expect(page.getByText('Tiempo · 61 BPM · compases 1–4')).toBeVisible();

  // Al volver, ofrece seguir donde se quedó
  await page.reload();
  await page.getByRole('button', { name: 'Continuar en el paso 2 ▶' }).click();
  await step(page, 2);
  await page.getByRole('button', { name: 'Paso 1: Despacio' }).click();
  await expect(page.getByText('✓ Superado')).toBeVisible();

  // Empezar de nuevo borra el avance
  await page.reload();
  await page.getByRole('button', { name: 'Empezar de nuevo' }).click();
  await step(page, 1);
  await expect(page.getByText('✓ Superado')).toBeHidden();
});

test('lección automática: el segundo tramo empieza en su compás y se califica solo con sus notas', async ({ page }) => {
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await step(page, 3);
  await expect(page.getByText('Tramo 2 de 2')).toBeVisible();
  await expect(page.getByText('Tiempo · 43 BPM · compases 5–8')).toBeVisible();

  const notes = notesOf(SCORE);
  await playSection(page, notes, SECTION_BEATS, 60);
  const panel = page.getByRole('region', { name: '¡Lo lograste!' });
  const stat = (label: string) => panel.locator('dt', { hasText: label }).locator('+ dd');
  await expect(panel.getByText('100%')).toBeVisible();
  // Solo cuentan las notas de los compases 5 a 8: ninguna del primer tramo queda como omitida
  await expect(stat('A tiempo')).toHaveText(String(notes.filter((note) => note.startBeats >= SECTION_BEATS).length));
  await expect(stat('Omitidas')).toHaveText('0');
});

test('lección automática a dos manos: cada mano por separado y la otra la toca la app', async ({ page }) => {
  await page.goto('/partituras/martinillo/leccion');
  await expect(page.getByText('La dividí en 3 tramos')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await expect(page.getByText('Paso 1 de 11')).toBeVisible();
  await expect(page.getByText('Mano derecha, despacio')).toBeVisible();
  await expect(page.getByText('La mano izquierda la toca la app.')).toBeVisible();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await expect(page.getByText('Mano izquierda, despacio')).toBeVisible();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await expect(page.getByText('Las dos manos juntas')).toBeVisible();
  await expect(page.getByText('Tiempo · 56 BPM · compases 1–4')).toBeVisible();
});

test('una partitura que no existe avisa y no se queda cargando', async ({ page }) => {
  await page.goto('/partituras/no-existe/leccion');
  await expect(page.getByText('No encontramos esa partitura.')).toBeVisible();
});
