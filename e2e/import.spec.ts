import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, tap, test } from './support';

const SCORE_FILE = 'public/contenido/partituras/oda-alegria-facil.musicxml';
const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Las notas de la partitura en orden, sacadas del mismo archivo que se importa. */
function notesOf(file: string): number[] {
  const pitches = readFileSync(file, 'utf-8').matchAll(/<step>([A-G])<\/step>\s*(?:<alter>(-?\d)<\/alter>\s*)?<octave>(\d)<\/octave>/g);
  return [...pitches].map(([, step, alter, octave]) => (Number(octave) + 1) * 12 + STEPS[step] + Number(alter ?? 0));
}

const stat = (page: Page, label: string) => page.locator('dt', { hasText: label }).locator('+ dd');

test('importar un MusicXML y practicarlo en modo espera hasta el resultado', async ({ page }) => {
  const notes = notesOf(SCORE_FILE);
  expect(notes).toHaveLength(30);

  await page.goto('/partituras');
  await page.locator('input[type=file]').setInputFiles(SCORE_FILE);
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await expect(page.locator('.vf-stavenote')).toHaveCount(30);
  await expect(page.getByText('Toca:')).toBeVisible();

  await tap(page, notes[0] + 1);
  await expect(stat(page, 'Errores')).toHaveText('1');
  await expect(page.getByText(/Esa fue/)).toBeVisible();

  // Cada nota espera a que Data la cuente, como una persona que toca y mira el cursor
  for (const [index, midi] of notes.entries()) {
    await tap(page, midi);
    if (index < notes.length - 1) await expect(stat(page, 'Correctas').first()).toHaveText(String(index + 1));
  }

  await expect(page.getByRole('region', { name: /Lo lograste/ })).toBeVisible();
  await expect(stat(page, 'Correctas').first()).toHaveText('30');
  await expect(stat(page, 'Errores').first()).toHaveText('1');
  await expect(page.getByLabel(/de 3 estrellas/)).toBeVisible();
});

test('un archivo que no es partitura se rechaza con un mensaje', async ({ page }) => {
  await page.goto('/partituras');
  await page.locator('input[type=file]').setInputFiles({ name: 'notas.musicxml', mimeType: 'text/xml', buffer: Buffer.from('esto no es una partitura') });
  await expect(page).toHaveURL(/\/partituras$/);
  await expect(page.locator('.text-tarde')).toBeVisible();
});

test.describe('leer un PDF con el servidor de partituras simulado', () => {
  const MUSICXML = readFileSync(SCORE_FILE, 'utf-8');
  const PDF = { name: 'oda.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n') };
  const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });

  test('manda las páginas, sigue el progreso y abre la revisión', async ({ page }) => {
    let sentBody = '';
    let polls = 0;
    await page.route('http://omr.prueba/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/salud') return route.fulfill(json({ ok: true, motor: 'audiveris' }));
      if (path === '/omr') {
        sentBody = route.request().postData() ?? '';
        return route.fulfill(json({ tareaId: 'tarea-1' }));
      }
      if (path === '/estado/tarea-1') return route.fulfill(json(polls++ === 0 ? { estado: 'procesando', progreso: 40 } : { estado: 'listo', progreso: 100 }));
      if (path === '/resultado/tarea-1') return route.fulfill(json({ musicxml: MUSICXML, confianza: [1, 0.4, 1, 1, 1, 1, 1, 1] }));
      return route.fulfill(json({ detail: 'ruta inesperada' }, 404));
    });

    await page.goto('/partituras');
    await page.locator('input[type=file]').setInputFiles(PDF);
    await expect(page.getByRole('heading', { name: 'Leer un PDF' })).toBeVisible();

    await page.getByPlaceholder('1-3, 5').fill('1-2');
    await page.getByRole('button', { name: 'Leer partitura' }).click();
    await expect(page.getByRole('button', { name: 'Leyendo… 40 %' })).toBeVisible();

    await expect(page).toHaveURL(/\/partituras\/mias\/\d+\/editar$/);
    await expect(page.getByLabel('Título')).toHaveValue('Oda a la alegría (fragmento)');
    expect(sentBody).toContain('name="paginas"');
    expect(sentBody).toContain('1,2');
  });

  test('si el servidor falla al leer, dice por qué y deja reintentar', async ({ page }) => {
    await page.route('http://omr.prueba/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/salud') return route.fulfill(json({ ok: true }));
      if (path === '/omr') return route.fulfill(json({ tareaId: 'tarea-2' }));
      return route.fulfill(json({ estado: 'error', progreso: 0, mensaje: 'Audiveris no pudo leer el PDF.' }));
    });

    await page.goto('/partituras');
    await page.locator('input[type=file]').setInputFiles(PDF);
    await page.getByRole('button', { name: 'Leer partitura' }).click();
    await expect(page.getByText('Audiveris no pudo leer el PDF.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Leer partitura' })).toBeEnabled();
  });

  test('con el servidor apagado lo avisa y no deja empezar', async ({ page }) => {
    await page.route('http://omr.prueba/**', (route) => route.abort());

    await page.goto('/partituras');
    await page.locator('input[type=file]').setInputFiles(PDF);
    await expect(page.getByText('El servidor de partituras no está disponible.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Leer partitura' })).toBeDisabled();
  });
});
