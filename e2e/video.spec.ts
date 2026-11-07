import type { Page } from '@playwright/test';
import { expect, test } from './support';

/**
 * Graba en el navegador un video de notas que caen: un teclado dibujado (Do3 a Mi5) con la escala de Do en negras
 * a 120 BPM. Cada bloque baja hasta el teclado y la tecla se enciende mientras suena. Devuelve el WebM.
 */
async function recordCascade(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(async () => {
    const WIDTH = 480;
    const HEIGHT = 320;
    const WHITE = 24;
    const TOP = 200;
    const SPEED = 160; // píxeles por segundo
    const BEAT = 0.5;
    const MELODY = [60, 62, 64, 65, 67, 69, 71, 72];
    const FIRST = 1; // segundo de la primera nota
    const WHITE_OF = [0, 2, 4, 5, 7, 9, 11];
    const BLACK_AT: Record<number, number> = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d')!;
    const whiteX = (midi: number) => (WHITE_OF.indexOf(midi % 12) + 7 * (Math.floor(midi / 12) - 4)) * WHITE;

    const paint = (seconds: number) => {
      context.fillStyle = '#1e1e24';
      context.fillRect(0, 0, WIDTH, HEIGHT);
      const sounding = MELODY.filter((_, i) => seconds >= FIRST + i * BEAT && seconds < FIRST + i * BEAT + BEAT * 0.8);
      // Bloques: el de abajo toca el teclado cuando la nota empieza
      context.fillStyle = '#78dc28';
      MELODY.forEach((midi, i) => {
        const start = FIRST + i * BEAT;
        const bottom = TOP - 2 - (start - seconds) * SPEED;
        const length = BEAT * 0.8 * SPEED;
        context.fillRect(whiteX(midi) + 2, bottom - length, WHITE - 4, Math.min(length, TOP - 2 - (bottom - length)));
      });
      context.fillStyle = '#1e1e24';
      context.fillRect(0, TOP - 2, WIDTH, 2);
      // Teclado: blancas de Do3 en adelante, encendidas en verde
      for (let i = 0; i * WHITE < WIDTH; i++) {
        const midi = 48 + 12 * Math.floor(i / 7) + WHITE_OF[i % 7];
        context.fillStyle = sounding.includes(midi) ? '#78dc28' : '#f0f0f0';
        context.fillRect(i * WHITE, TOP, WHITE, 100);
        context.fillStyle = '#3c3c3c';
        context.fillRect(i * WHITE, TOP, 1, 100);
      }
      context.fillStyle = '#141414';
      for (let octave = 0; octave < 3; octave++) {
        for (const at of Object.values(BLACK_AT)) context.fillRect((octave * 7 + at) * WHITE - 7, TOP, 14, 62);
      }
    };

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 4_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => chunks.push(event.data);
    const stopped = new Promise((resolve) => (recorder.onstop = resolve));
    const total = FIRST + MELODY.length * BEAT + 1;
    paint(0);
    recorder.start();
    const begin = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const seconds = (performance.now() - begin) / 1000;
        paint(seconds);
        if (seconds < total) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    recorder.stop();
    await stopped;
    const buffer = await new Blob(chunks, { type: 'video/webm' }).arrayBuffer();
    let binary = '';
    new Uint8Array(buffer).forEach((byte) => (binary += String.fromCharCode(byte)));
    return btoa(binary);
  });
  return Buffer.from(base64, 'base64');
}

test('video a partitura: lee un video de notas que caen, encuentra el teclado y guarda la partitura', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/herramientas?vista=video');
  const webm = await recordCascade(page);

  await page.locator('input[type="file"]').setInputFiles({ name: 'escala-cascada.webm', mimeType: 'video/webm', buffer: webm });
  await page.getByRole('button', { name: 'Leer el video' }).click();
  await expect(page.getByRole('heading', { name: 'Lo que se leyó' })).toBeVisible({ timeout: 120_000 });

  // El teclado dibujado: de Do3 a Mi5, con el Do central marcado
  await expect(page.getByRole('img', { name: /Teclado encontrado en el video, de Do3 a/ })).toBeVisible();
  await expect(page.getByText('El punto rosa es el Do central (Do4).', { exact: false })).toBeVisible();
  // Los bloques verdes caen: las notas salen de ellos, y con un solo color las manos van por altura
  await expect(page.getByText('Las notas salen de los bloques que caen', { exact: false })).toBeVisible();
  await expect(page.getByText('Las manos se reparten por altura', { exact: false })).toBeVisible();
  await expect(page.locator('dt', { hasText: 'Tonalidad' }).locator('+ dd')).toHaveText('Do mayor');
  await expect(page.locator('dt', { hasText: 'Notas' }).locator('+ dd')).toHaveText('8');

  // Subir una octava no cambia la tonalidad ni las notas
  await page.getByRole('button', { name: 'Subir una octava' }).click();
  await expect(page.getByText('+1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Bajar una octava' }).click();

  // El nombre sugerido sale del archivo, y se puede cambiar antes de guardar
  const title = page.getByRole('textbox', { name: 'Nombre de la pieza' });
  await expect(title).toHaveValue('escala cascada');
  await title.fill('Mi escala que cae');

  await page.getByRole('button', { name: 'Guardar en Tus partituras y practicar →' }).click();
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await expect(page.getByText(/Importada de un video/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mi escala que cae' })).toBeVisible();
});
