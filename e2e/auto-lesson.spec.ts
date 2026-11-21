import type { Page } from '@playwright/test';
import { expect, notesOf, openOptions, playAt, tap, test, waitForStart, type ScoreNote } from './support';

// La Oda a la alegría (72 BPM, 8 compases, una mano): dos tramos de 4 compases (16 negras cada uno), 8 pasos
const SCORE = 'public/contenido/partituras/oda-alegria-facil.musicxml';
const TEMPO = 72;
const SECTION_BEATS = 16;

const step = (page: Page, number: number, total = 8) => expect(page.getByText(`Paso ${number} de ${total}`)).toBeVisible();
const passed = (page: Page) => page.getByRole('region', { name: '¡Lo lograste!' });
const inSection = (notes: ScoreNote[], offsetBeats: number) => notes.filter((note) => note.startBeats >= offsetBeats && note.startBeats < offsetBeats + SECTION_BEATS);

/** En espera: toca una nota y espera a que la app la cuente antes de seguir (dos notas iguales seguidas no se confunden). */
async function tapInWait(page: Page, midi: number, correctAfter: number): Promise<void> {
  await tap(page, midi);
  await expect(page.locator('dt', { hasText: 'Correctas' }).locator('+ dd').first()).toHaveText(String(correctAfter));
}

/** Toca perfecto, con el metrónomo, las notas del tramo que empieza en `offsetBeats`, a `speed` % del tempo. */
async function playSection(page: Page, notes: ScoreNote[], offsetBeats: number, speed: number): Promise<void> {
  const beatMs = 60000 / ((TEMPO * speed) / 100);
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const start = await waitForStart(page, beatMs);
  await playAt(page, inSection(notes, offsetBeats).map((note) => ({ midi: note.midi, at: start + (note.startBeats - offsetBeats) * beatMs })));
  await expect(passed(page)).toBeVisible({ timeout: 60_000 });
}

test('lección automática: el primer paso es nota por nota, termina al final del tramo y se recuerda al volver', async ({ page }) => {
  const notes = notesOf(SCORE);
  await page.goto('/partituras/oda-alegria-facil');
  await page.getByRole('link', { name: '🎓 Aprender paso a paso' }).click();
  await expect(page.getByText('La dividí en 2 tramos')).toBeVisible();
  await expect(page.getByText('Tramo 1: compases 1–4')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();

  await step(page, 1);
  await expect(page.getByText('A mi ritmo · compases 1–4')).toBeVisible();
  await expect(page.getByText('Toca: Mi4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Siguiente ▶' })).toBeDisabled();
  // En espera basta con tocar las notas en orden; al terminar el compás 4 ya sale el resultado
  for (const [index, note] of inSection(notes, 0).entries()) await tapInWait(page, note.midi, index + 1);
  const panel = passed(page);
  await expect(panel).toBeVisible();
  await expect(panel.locator('dt', { hasText: 'Correctas' }).locator('+ dd')).toHaveText(String(inSection(notes, 0).length));

  await expect(page.getByText('✓ Superado')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente ▶' }).click();
  await step(page, 2);
  await expect(page.getByText('Con el pulso · 43 BPM · compases 1–4')).toBeVisible();

  // Al volver, ofrece seguir donde se quedó
  await page.reload();
  await page.getByRole('button', { name: 'Continuar en el paso 2 ▶' }).click();
  await step(page, 2);
  await page.getByRole('button', { name: 'Paso 1: Nota por nota' }).click();
  await expect(page.getByText('✓ Superado')).toBeVisible();

  // Empezar de nuevo borra el avance
  await page.reload();
  await page.getByRole('button', { name: 'Empezar de nuevo' }).click();
  await step(page, 1);
  await expect(page.getByText('✓ Superado')).toBeHidden();
});

test('lección automática: un tramo despacio con metrónomo aprueba, y el segundo tramo se califica solo con sus notas', async ({ page }) => {
  const notes = notesOf(SCORE);
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Saltar paso' }).click();
  await step(page, 5);
  await expect(page.getByText('Tramo 2 de 2')).toBeVisible();
  await expect(page.getByText('Con el pulso · 43 BPM · compases 5–8')).toBeVisible();

  await playSection(page, notes, SECTION_BEATS, 60);
  const panel = passed(page);
  const stat = (label: string) => panel.locator('dt', { hasText: label }).locator('+ dd');
  await expect(panel.getByText('100%')).toBeVisible();
  // Solo cuentan las notas de los compases 5 a 8: ninguna del primer tramo queda como omitida
  await expect(stat('A tiempo')).toHaveText(String(inSection(notes, SECTION_BEATS).length));
  await expect(stat('Omitidas')).toHaveText('0');
  await expect(page.getByText('✓ Superado')).toBeVisible();
});

test('lección automática a dos manos: nota por nota con la mano izquierda solo pide sus notas', async ({ page }) => {
  await page.goto('/partituras/martinillo/leccion');
  await expect(page.getByText('La dividí en 3 tramos')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await step(page, 1, 16);
  await expect(page.getByText('Mano derecha, nota por nota')).toBeVisible();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await expect(page.getByText('Mano derecha, despacio')).toBeVisible();
  await expect(page.getByText('La mano izquierda la toca la app.')).toBeVisible();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await expect(page.getByText('Mano izquierda, nota por nota')).toBeVisible();

  // En los compases 1 a 4 la izquierda toca un Do3 redondo por compás; las notas de la derecha se saltan solas
  await expect(page.getByText('Toca: Do3')).toBeVisible();
  for (let i = 0; i < 4; i++) await tapInWait(page, 48, i + 1);
  await expect(passed(page)).toBeVisible();
  await expect(passed(page).locator('dt', { hasText: 'Errores' }).locator('+ dd')).toHaveText('0');
});

test('en Canciones, el modo A mi ritmo también deja elegir la mano y el tramo', async ({ page }) => {
  await page.goto('/partituras/martinillo');
  await openOptions(page);
  await page.getByRole('combobox', { name: 'Manos' }).selectOption({ label: 'Izquierda' });
  await page.getByRole('combobox', { name: 'Desde' }).selectOption('3');
  await page.getByRole('combobox', { name: 'Hasta' }).selectOption('4');
  await expect(page.getByText('Toca: Do3')).toBeVisible();
  for (let i = 0; i < 2; i++) await tapInWait(page, 48, i + 1);
  await expect(passed(page)).toBeVisible();
  await expect(passed(page).locator('dt', { hasText: 'Correctas' }).locator('+ dd')).toHaveText('2');
});

test('una partitura que no existe avisa y no se queda cargando', async ({ page }) => {
  await page.goto('/partituras/no-existe/leccion');
  await expect(page.getByText('No encontramos esa partitura.')).toBeVisible();
});
