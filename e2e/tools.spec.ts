import type { Page } from '@playwright/test';
import { expect, playAt, tap, test } from './support';

const DRUM_NOTE_ON = 0x99;
const NOTE_ON = 0x90;

/** Presiona varias teclas a la vez (sin soltarlas) o las suelta. */
async function hold(page: Page, notes: number[], down = true): Promise<void> {
  await page.evaluate(
    ([list, velocity]) => list.forEach((midi) => window.fakeMidi.send([0x90, midi, velocity])),
    [notes, down ? 80 : 0] as const,
  );
}

/** Notas que la app mandó a sonar por el teclado (sin el metrónomo), desde `from`. */
function soundedNotes(page: Page, from = 0): Promise<number[]> {
  return page.evaluate(
    ([start, status]) => window.fakeMidi.sent.slice(start).filter(({ bytes }) => bytes[0] === status && bytes[2] > 0).map(({ bytes }) => bytes[1]),
    [from, NOTE_ON] as const,
  );
}

const INTERVAL_NAMES: Record<number, string> = { 1: 'segunda menor', 2: 'segunda mayor', 3: 'tercera menor', 4: 'tercera mayor', 5: 'cuarta justa', 7: 'quinta justa', 9: 'sexta mayor', 12: 'octava' };

test('acordes: dice qué acorde forman las teclas presionadas y su inversión', async ({ page }) => {
  await page.goto('/herramientas');
  const detector = page.locator('[aria-live="polite"]').filter({ hasText: /Presiona varias teclas|—/ }).first();
  await expect(detector).toBeVisible();

  await hold(page, [60, 64, 67]);
  await expect(page.getByText('Do mayor', { exact: true })).toBeVisible();
  await expect(page.getByText('Cifrado C · estado fundamental')).toBeVisible();
  await hold(page, [60, 64, 67], false);

  await hold(page, [64, 67, 72]);
  await expect(page.getByText('Cifrado C · primera inversión')).toBeVisible();
  await hold(page, [64, 67, 72], false);

  await hold(page, [57, 60, 64, 67]);
  await expect(page.getByText('La menor séptima', { exact: true })).toBeVisible();
  await hold(page, [57, 60, 64, 67], false);

  await hold(page, [60, 67]);
  await expect(page.getByText('quinta justa', { exact: true })).toBeVisible();
  await hold(page, [60, 67], false);
  await expect(page.getByText('Presiona varias teclas a la vez')).toBeVisible();
});

test('oído: Bit toca un intervalo, la respuesta correcta suma y la equivocada dice cuál era', async ({ page }) => {
  await page.goto('/herramientas?vista=oido');
  const before = await page.evaluate(() => window.fakeMidi.sent.length);
  await page.getByRole('button', { name: '🔊 Escuchar' }).click();
  await expect.poll(async () => (await soundedNotes(page, before)).length).toBe(2);
  const [low, high] = await soundedNotes(page, before);
  await page.getByRole('button', { name: INTERVAL_NAMES[high - low], exact: true }).click();
  await expect(page.getByText(/^¡Bien!/)).toBeVisible();
  await expect(page.getByText('Aciertos 1 de 1 · seguidos 1')).toBeVisible();

  // Otra ronda: una respuesta equivocada a propósito
  const next = await page.evaluate(() => window.fakeMidi.sent.length);
  await page.getByRole('button', { name: 'Siguiente →' }).click();
  await expect.poll(async () => (await soundedNotes(page, next)).length).toBe(2);
  const [a, b] = await soundedNotes(page, next);
  const wrong = ['segunda mayor', 'tercera mayor', 'quinta justa', 'octava'].find((name) => name !== INTERVAL_NAMES[b - a])!;
  await page.getByRole('button', { name: wrong, exact: true }).click();
  await expect(page.getByText(`Era una ${INTERVAL_NAMES[b - a]}.`, { exact: false })).toBeVisible();
  await expect(page.getByText('Aciertos 1 de 2 · seguidos 0 · mejor racha 1')).toBeVisible();
});

test('lectura: cada acierto trae otra nota y una nota equivocada se avisa sin avanzar', async ({ page }) => {
  await page.goto('/herramientas?vista=lectura');
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const shown = page.locator('[data-nota]');
  const score = page.locator('p.etiqueta', { hasText: 'Aciertos' }).locator('+ p');

  for (let hits = 1; hits <= 3; hits++) {
    const midi = Number(await shown.getAttribute('data-nota'));
    await tap(page, midi);
    await expect(score).toHaveText(String(hits));
  }
  const midi = Number(await shown.getAttribute('data-nota'));
  await tap(page, midi + 1);
  await expect(page.getByText(/^Esa fue .+\. Busca otra vez\.$/)).toBeVisible();
  await expect(score).toHaveText('3');
  await expect(shown).toHaveAttribute('data-nota', String(midi));
});

test('componer: graba con el metrónomo, escribe la partitura, exporta el MusicXML y la guarda para practicar', async ({ page }) => {
  await page.goto('/herramientas?vista=componer');
  const beatMs = 60000 / 80; // tempo de inicio
  await page.getByRole('button', { name: '● Grabar' }).click();
  await expect(page.getByText(/Cuenta un compás/)).toBeVisible();
  const handle = await page.waitForFunction((status) => {
    const clicks = window.fakeMidi.sent.filter(({ bytes }) => bytes[0] === status);
    return clicks.length >= 2 ? clicks[0].at! : null;
  }, DRUM_NOTE_ON);
  const start = (await handle.jsonValue())! + 4 * beatMs; // un compás de 4/4 de conteo

  // Do Re Mi Fa en negras y Sol en blanca: compás y medio
  const melody = [60, 62, 64, 65, 67];
  await playAt(page, melody.map((midi, beat) => ({ midi, at: start + beat * beatMs })));
  await expect(page.getByText('● Grabando · compás 2')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(2 * beatMs);
  await page.getByRole('button', { name: '■ Detener' }).click();

  await expect(page.getByText('2 compases de 4/4 · 80 BPM')).toBeVisible();
  await page.getByRole('textbox', { name: 'Título' }).fill('Escala de prueba');

  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: /MusicXML/ }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/\.musicxml$/);
  const xml = await (await download.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks).toString('utf8'));
  expect(xml).toContain('Escala de prueba');
  expect([...xml.matchAll(/<step>([A-G])<\/step>/g)].map((match) => match[1])).toEqual(['C', 'D', 'E', 'F', 'G']);

  await page.getByRole('button', { name: 'Guardar y practicar' }).click();
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await expect(page.getByRole('heading', { name: 'Escala de prueba' })).toBeVisible();
  await expect(page.getByText(/Tu composición/)).toBeVisible();
});

/** Audio WAV de una escala (Do, Re, Mi, Fa, Sol) con tonos parecidos a un piano: fundamental y armónicos que se apagan. */
function scaleWav(): Buffer {
  const rate = 22050;
  const noteSeconds = 0.6;
  const notes = [60, 62, 64, 65, 67];
  const samples = new Int16Array(Math.round(rate * noteSeconds * notes.length + rate * 0.5));
  notes.forEach((midi, index) => {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const offset = Math.round(index * noteSeconds * rate);
    for (let i = 0; i < noteSeconds * rate; i++) {
      const t = i / rate;
      const envelope = Math.exp(-3 * t) * Math.min(1, i / 50);
      const value = [1, 0.5, 0.25, 0.12].reduce((sum, gain, h) => sum + gain * Math.sin(2 * Math.PI * frequency * (h + 1) * t), 0);
      samples[offset + i] = Math.round(value * envelope * 9000);
    }
  });
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.byteLength, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.byteLength, 40);
  return Buffer.concat([header, Buffer.from(samples.buffer)]);
}

test('MP3 a piano: convierte un audio de piano en una partitura y la guarda', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/herramientas?vista=mp3');
  await page.locator('input[type="file"]').setInputFiles({ name: 'escala.wav', mimeType: 'audio/wav', buffer: scaleWav() });
  await page.getByRole('button', { name: 'Piano solo' }).click();
  await page.getByRole('button', { name: 'Convertir' }).click();

  await expect(page.getByText('Do mayor')).toBeVisible({ timeout: 180_000 });
  const notes = page.locator('dt', { hasText: 'Notas' }).locator('+ dd');
  await expect(notes).toHaveText(/^\d+$/);
  expect(Number(await notes.textContent())).toBeGreaterThanOrEqual(5);

  await expect(page.getByRole('textbox', { name: 'Nombre de la pieza' })).toHaveValue('escala');
  await page.getByRole('textbox', { name: 'Nombre de la pieza' }).fill('Escala del piano');
  await page.getByRole('button', { name: 'Guardar en Tus partituras y practicar →' }).click();
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await expect(page.getByText(/Importada de MP3 a piano/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Escala del piano' })).toBeVisible();
  await expect(page.locator('.vf-stavenote').first()).toBeVisible();
});

test('escalas: marca la nota que sigue con su dedo, avisa la equivocada y al terminar dice si salió limpia', async ({ page }) => {
  await page.goto('/herramientas?vista=escalas');
  const list = page.getByRole('list', { name: 'Notas de Do mayor' });
  await expect(list).toHaveAttribute('data-sigue', '60');
  await expect(list.locator('[aria-current="step"]')).toHaveText(/1\s*Do/);

  // Una tecla equivocada no avanza y dice cuál sigue
  await tap(page, 61);
  await expect(page.getByText(/^Esa fue .+\. Sigue Do4, con el dedo 1\.$/)).toBeVisible();
  await expect(list).toHaveAttribute('data-sigue', '60');

  // Sube y baja siguiendo lo que marca la pantalla
  for (let i = 0; i < 15; i++) {
    const midi = Number(await list.getAttribute('data-sigue'));
    await tap(page, midi);
    if (i < 14) await expect(list).not.toHaveAttribute('data-sigue', String(midi));
  }
  await expect(page.getByText(/Terminaste con 1 error\. 94 % en/)).toBeVisible();

  // Otra escala y la otra mano: empieza de cero, una octava abajo
  await page.getByLabel('Tonalidad').selectOption({ label: 'Sol mayor' });
  await page.getByRole('button', { name: 'Izquierda' }).click();
  const other = page.getByRole('list', { name: 'Notas de Sol mayor' });
  await expect(other).toHaveAttribute('data-sigue', '55');
  await expect(other.locator('[aria-current="step"]')).toHaveText(/5\s*Sol/);

  // Sin errores sale limpia y guarda el mejor tiempo
  for (let i = 0; i < 15; i++) await tap(page, Number(await other.getAttribute('data-sigue')));
  await expect(page.getByText(/¡Limpia! 100 % en/)).toBeVisible();
  await expect(page.getByText(/Es tu mejor tiempo limpio en esta computadora\./)).toBeVisible();

  // Con metrónomo dice cuántas notas cayeron con el pulso; la menor armónica está entre las escalas
  await page.getByLabel('Tonalidad').selectOption({ label: 'La menor armónica' });
  await page.getByRole('group', { name: 'Metrónomo' }).getByRole('button', { name: '60' }).click();
  await page.waitForFunction((status) => window.fakeMidi.sent.filter(({ bytes }) => bytes[0] === status).length >= 2, DRUM_NOTE_ON);
  const harmonic = page.getByRole('list', { name: 'Notas de La menor armónica' });
  for (let i = 0; i < 15; i++) await tap(page, Number(await harmonic.getAttribute('data-sigue')));
  await expect(page.getByText(/\d+ de 15 notas con el pulso\./)).toBeVisible();
});

test('ritmo: cuenta un compás, califica cada golpe y distingue a tiempo, atrasado y sin tocar', async ({ page }) => {
  await page.goto('/herramientas?vista=ritmo');
  const board = page.locator('[data-golpes]');
  const onsets = (await board.getAttribute('data-golpes'))!.split(' ').map(Number);
  const beatMs = Number(await board.getAttribute('data-pulso'));
  expect(onsets.length).toBeGreaterThanOrEqual(2);

  await page.getByRole('button', { name: '▶ Empezar' }).click();
  await expect(page.getByText(/Escucha el conteo/)).toBeVisible();
  const handle = await page.waitForFunction((status) => {
    const clicks = window.fakeMidi.sent.filter(({ bytes }) => bytes[0] === status);
    return clicks.length >= 2 ? clicks[0].at! : null;
  }, DRUM_NOTE_ON);
  const start = (await handle.jsonValue())! + 4 * beatMs; // un compás de conteo

  // Todos a tiempo, menos el segundo (180 ms tarde) y el último (sin tocar)
  const hits = onsets.slice(0, -1).map((beat, i) => ({ midi: 60, at: start + beat * beatMs + (i === 1 ? 180 : 0) }));
  await playAt(page, hits);

  await expect(board).toHaveAttribute('data-fase', 'done', { timeout: 20_000 });
  await expect(page.getByText('✕ sin tocar')).toHaveCount(1);
  await expect(page.getByText('→ atrasado')).toHaveCount(onsets.length > 2 ? 1 : 0);
  await expect(page.getByText('✓ a tiempo')).toHaveCount(onsets.length > 2 ? onsets.length - 2 : 1);
  await expect(page.getByText(new RegExp(`de ${onsets.length} a tiempo`))).toBeVisible();

  // Otro ritmo borra la calificación
  await page.getByRole('button', { name: 'Otro ritmo' }).click();
  await expect(board).toHaveAttribute('data-fase', 'ready');
  await expect(page.getByText('✕ sin tocar')).toHaveCount(0);
});
