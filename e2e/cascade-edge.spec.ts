import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { Page } from '@playwright/test';
import { BEAT_MS, cascadeDrift, expect, notesOf, onBeat, openOptions, playAt, test, walkWithCascade, waitForStart } from './support';

// El paquete no trae exportaciones que Node pueda leer como módulo
const { Midi } = createRequire(import.meta.url)('@tonejs/midi') as typeof import('@tonejs/midi');

const ODE = 'public/contenido/partituras/oda-alegria-facil.musicxml';

const host = (page: Page) => page.locator('[data-cascada]');
const blocks = (page: Page) => page.locator('[data-cascada] [data-midi]');
const current = (page: Page) => page.locator('[data-cascada] [data-state="current"]');
const results = (page: Page) => page.getByRole('region', { name: /Lo lograste|Casi/ });
const stat = (page: Page, label: string) => results(page).locator('dt', { hasText: label }).locator('+ dd');
const liveStat = (page: Page, label: string) => page.locator('dt', { hasText: label }).first().locator('+ dd');

/** Ajustes guardados, como si ya se hubieran elegido en una visita anterior. */
async function withSettings(page: Page, state: Record<string, unknown>): Promise<void> {
  await page.addInitScript((saved) => localStorage.setItem('data.ajustes', JSON.stringify({ state: saved, version: 0 })), { practiceView: 'cascade', ...state });
}

async function open(page: Page, score: string): Promise<void> {
  await page.goto(`/partituras/${score}`);
  await expect(page.getByText('Toca:')).toBeVisible({ timeout: 30_000 });
  await expect(host(page)).toBeVisible();
}

/** Lo más lejos que queda una columna de su tecla, en px. */
const worstColumn = (page: Page) =>
  page.evaluate(() => {
    const offsets = [...document.querySelectorAll<HTMLElement>('[data-cascada] [data-midi]')].map((block) => {
      const key = document.querySelector(`[role="group"] [data-midi="${block.dataset.midi}"]`)!.getBoundingClientRect();
      const box = block.getBoundingClientRect();
      return Math.max(Math.abs(box.left - key.left), Math.abs(box.width - key.width));
    });
    return Math.max(0, ...offsets);
  });

/**
 * Nombres que no caben en su bloque. Se mide el texto mismo: como va centrado, lo que se sale por la izquierda
 * no cuenta en scrollWidth.
 */
const clippedLabels = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-cascada] [data-midi]')]
      .filter((block) => {
        if (block.textContent === '') return false;
        const range = document.createRange();
        range.selectNodeContents(block);
        const text = range.getBoundingClientRect();
        return text.width > block.clientWidth + 0.5 || text.height > block.clientHeight + 0.5;
      })
      .map((block) => `${block.textContent} (${block.clientWidth}×${block.clientHeight})`),
  );

const SIZES = [
  { width: 1280, height: 600 },
  { width: 900, height: 640 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

test.describe('tamaños de pantalla', () => {
  for (const size of SIZES) {
    test(`a ${size.width}×${size.height} queda alineada y sin desbordarse`, async ({ page }) => {
      await page.setViewportSize(size);
      await withSettings(page, {});
      await open(page, 'barcarola-de-bit');
      await expect.poll(() => worstColumn(page)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect((await host(page).boundingBox())!.height).toBeGreaterThan(80);
    });
  }

  test('se vuelve a alinear al cambiar el tamaño de la ventana', async ({ page }) => {
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');
    await expect.poll(() => worstColumn(page)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 1000, height: 700 });
    await expect.poll(() => worstColumn(page)).toBeLessThanOrEqual(1);
    const firstNote = current(page);
    await expect.poll(async () => {
      const box = (await host(page).boundingBox())!;
      return Math.abs(box.y + box.height - ((await firstNote.boundingBox())!.y + (await firstNote.boundingBox())!.height));
    }).toBeLessThanOrEqual(1);
  });

  test('con el texto al 150 % sigue alineada', async ({ page }) => {
    await withSettings(page, { textScale: 150 });
    await open(page, 'oda-alegria-facil');
    await expect.poll(() => worstColumn(page)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('teclado de 88 teclas y nombres', () => {
  test('con 88 teclas cada columna sigue sobre su tecla', async ({ page }) => {
    await withSettings(page, { keyboardSize: 88 });
    await open(page, 'barcarola-de-bit');
    await expect(page.locator('[role="group"] [data-midi="21"]')).toBeAttached();
    await expect.poll(() => worstColumn(page)).toBeLessThanOrEqual(1);
  });

  for (const [title, state] of [
    ['61 teclas en Do-Re-Mi', {}],
    ['61 teclas en A-B-C', { naming: 'abc' }],
    ['88 teclas en Do-Re-Mi', { keyboardSize: 88 }],
    ['88 teclas en A-B-C', { keyboardSize: 88, naming: 'abc' }],
  ] as const) {
    test(`ningún nombre queda recortado: ${title}`, async ({ page }) => {
      await withSettings(page, state);
      for (const score of ['para-elisa-inicio', 'u05-l04-re-mayor', 'canta-con-bit']) {
        await open(page, score);
        await expect.poll(() => blocks(page).count()).toBeGreaterThan(0);
        expect(await clippedLabels(page), score).toEqual([]);
      }
    });
  }
});

test.describe('capas', () => {
  test('la explicación tapa la leyenda y la línea de la cascada', async ({ page }) => {
    await withSettings(page, {});
    await open(page, 'barcarola-de-bit');
    await page.getByRole('button', { name: /Explicación/ }).click();

    const covered = await page.evaluate(() => {
      const hostBox = document.querySelector('[data-cascada]')!.getBoundingClientRect();
      const legend = document.querySelector('[data-cascada] p')!.getBoundingClientRect();
      const top = (x: number, y: number) => !!document.elementFromPoint(x, y)?.closest('[data-cascada]');
      return { legend: top(legend.left + legend.width / 2, legend.top + legend.height / 2), line: top(hostBox.left + hostBox.width / 2, hostBox.bottom - 1) };
    });
    expect(covered).toEqual({ legend: false, line: false });
  });
});

test.describe('otras formas de tocar y moverse', () => {
  test('avanza con el ratón y con el teclado de la computadora', async ({ page }) => {
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');

    await page.locator('[role="group"] [data-midi="64"]').click();
    await expect(blocks(page).nth(0)).toHaveAttribute('data-state', 'played');

    await page.keyboard.press('KeyD');
    await expect(blocks(page).nth(1)).toHaveAttribute('data-state', 'played');
    await expect(blocks(page).nth(2)).toHaveAttribute('data-state', 'current');
  });

  test('en Solo ver se mueve con las flechas y regresa al inicio', async ({ page }) => {
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');
    await page.getByRole('button', { name: 'Solo ver' }).click();

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(blocks(page).nth(2)).toHaveAttribute('data-state', 'current');
    await page.keyboard.press('ArrowLeft');
    await expect(blocks(page).nth(1)).toHaveAttribute('data-state', 'current');
    await page.getByRole('button', { name: 'Volver al inicio' }).click();
    await expect(blocks(page).nth(0)).toHaveAttribute('data-state', 'current');
  });

  test('cambiar de vista no pierde lo avanzado', async ({ page }) => {
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');
    await page.keyboard.press('KeyD');
    await page.keyboard.press('KeyD');
    await expect(liveStat(page, 'Correctas')).toHaveText('2');

    await page.getByLabel('Vista').selectOption('score');
    await expect(host(page)).toHaveCount(0);
    await expect(liveStat(page, 'Correctas')).toHaveText('2');
    await page.keyboard.press('KeyF');
    await expect(liveStat(page, 'Correctas')).toHaveText('3');

    await page.getByLabel('Vista').selectOption('cascade');
    await expect(blocks(page).nth(2)).toHaveAttribute('data-state', 'played');
    await expect(blocks(page).nth(3)).toHaveAttribute('data-state', 'current');
  });

  test('"Otra vez" regresa la cascada al inicio', async ({ page }) => {
    await withSettings(page, {});
    await open(page, 'u02-l02-escalera');
    expect((await walkWithCascade(page)).stuck).toBeNull();
    await expect(results(page)).toBeVisible();

    await results(page).getByRole('button', { name: 'Otra vez' }).click();
    await expect(results(page)).toHaveCount(0);
    await expect(blocks(page).nth(0)).toHaveAttribute('data-state', 'current');
    await expect(liveStat(page, 'Correctas')).toHaveText('0');
  });

  test('con movimiento tranquilo la nota queda sobre la línea', async ({ page }) => {
    await withSettings(page, { motion: 'calm' });
    await open(page, 'oda-alegria-facil');
    await page.keyboard.press('KeyD');
    await expect(blocks(page).nth(1)).toHaveAttribute('data-state', 'current');
    await expect.poll(async () => {
      const box = (await host(page).boundingBox())!;
      const note = (await blocks(page).nth(1).boundingBox())!;
      return Math.abs(box.y + box.height - note.y - note.height);
    }).toBeLessThanOrEqual(1);
  });
});

test.describe('modo tiempo', () => {
  test('un tramo a media velocidad: va al ritmo y solo califica ese tramo', async ({ page }) => {
    const notes = notesOf(ODE).filter((note) => note.startBeats >= 8 && note.startBeats < 16);
    const beatMs = BEAT_MS * 2;
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');
    await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
    await openOptions(page);
    const bpm = page.getByLabel('Pulsos por minuto');
    await bpm.fill(String(Math.round(Number(await bpm.inputValue()) / 2)));
    await bpm.press('Enter');
    await page.getByLabel('Desde').selectOption('3');
    await page.getByLabel('Hasta').selectOption('4');
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    const start = await waitForStart(page, beatMs);

    expect(await cascadeDrift(page, { startAt: start, beatMs, noteBeat: 10, blockIndex: 10, offsetBeats: 8 })).toBeLessThan(0.3);
    await playAt(page, notes.map((note) => ({ midi: note.midi, at: start + (note.startBeats - 8) * beatMs })));

    await expect(results(page)).toBeVisible({ timeout: 60_000 });
    await expect(stat(page, 'A tiempo')).toHaveText(String(notes.length));
    await expect(results(page).getByText('Tramo 3–4 · 36 BPM')).toBeVisible();
    await expect(page.locator('[data-cascada] [data-verdict]')).toHaveCount(notes.length);
  });

  test('con una sola mano la otra se apaga y la toca la app', async ({ page }) => {
    await withSettings(page, {});
    await open(page, 'barcarola-de-bit');
    await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
    await openOptions(page);
    await page.getByLabel('Manos').selectOption('right');

    const own = (hand: string) => page.locator(`[data-cascada] [data-hand="${hand}"]`).evaluateAll((list) => [...new Set(list.map((block) => (block as HTMLElement).dataset.own))]);
    expect(await own('right')).toEqual(['true']);
    expect(await own('left')).toEqual(['false']);

    await page.getByRole('button', { name: '▶ Empezar' }).click();
    await page.waitForFunction(() => window.fakeMidi.sent.some(({ bytes }) => bytes[0] === 0x90 && bytes[2] > 0), undefined, { timeout: 30_000 });
    await page.getByRole('button', { name: '⏹ Detener' }).click();
    await expect(results(page)).toHaveCount(0);
  });

  test('un vals de 3/4 también cae a tiempo', async ({ page }) => {
    const notes = notesOf('public/contenido/partituras/u03-l04-mi-primer-vals.musicxml');
    const tempo = Number(/<per-minute>(\d+)<\/per-minute>/.exec(readFileSync('public/contenido/partituras/u03-l04-mi-primer-vals.musicxml', 'utf-8'))![1]);
    const beatMs = 60000 / tempo;
    await withSettings(page, {});
    await open(page, 'u03-l04-mi-primer-vals');
    await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
    await openOptions(page);
    await page.getByLabel('Hasta').selectOption('2');
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    const start = await waitForStart(page, beatMs, 3);

    const first = notes.filter((note) => note.startBeats < 6);
    await playAt(page, first.map((note) => ({ midi: note.midi, at: start + note.startBeats * beatMs })));
    await expect(results(page)).toBeVisible({ timeout: 60_000 });
    await expect(stat(page, 'A tiempo')).toHaveText(String(first.length));
    await expect(stat(page, 'Omitidas')).toHaveText('0');
  });

  test('al repetir, cada pasada empieza sin las marcas de la anterior', async ({ page }) => {
    const notes = notesOf(ODE).slice(0, 4);
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');
    await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
    await openOptions(page);
    await page.getByLabel('Hasta').selectOption('1');
    await page.getByLabel('Repetir').check();
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    const start = await waitForStart(page);
    await playAt(page, notes.map((note) => onBeat(note, start)));

    await expect(page.locator('dt', { hasText: 'Pasada 1' })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-cascada] [data-verdict]')).toHaveCount(0, { timeout: 30_000 });
    await page.getByRole('button', { name: '⏹ Detener' }).click();
    await expect(page.getByRole('button', { name: '▶ Empezar' })).toBeVisible();
  });

  test('cambiar a la partitura y volver en plena práctica no la interrumpe', async ({ page }) => {
    const notes = notesOf(ODE).slice(0, 8);
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');
    await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
    await openOptions(page);
    await page.getByLabel('Hasta').selectOption('2');
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    const start = await waitForStart(page);
    await playAt(page, notes.map((note) => onBeat(note, start)));

    await page.getByLabel('Vista').selectOption('score');
    await expect(host(page)).toHaveCount(0);
    await page.getByLabel('Vista').selectOption('cascade');
    await expect(host(page)).toBeVisible();

    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    await expect(stat(page, 'A tiempo')).toHaveText('8');
  });

  test('al cerrar los resultados se quitan las marcas', async ({ page }) => {
    const notes = notesOf(ODE).slice(0, 4);
    await withSettings(page, {});
    await open(page, 'oda-alegria-facil');
    await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
    await openOptions(page);
    await page.getByLabel('Hasta').selectOption('1');
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    const start = await waitForStart(page);
    await playAt(page, notes.map((note) => onBeat(note, start)));
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-cascada] [data-verdict]')).toHaveCount(4);

    await results(page).getByRole('button', { name: 'Cerrar' }).click();
    await expect(results(page)).toHaveCount(0);
    await expect(page.locator('[data-cascada] [data-verdict]')).toHaveCount(0);
  });
});

test.describe('dentro de una lección', () => {
  const lesson = (paso: object) => ({
    id: 'u01-l01',
    unidad: 1,
    titulo: 'Lección de prueba',
    duracionMin: 5,
    objetivos: [],
    pasos: [paso],
    ayudas: { nombresNotas: false, colores: true, dedos: false },
    desbloquea: 'u01-l02',
  });
  const serve = (page: Page, paso: object) => page.route('**/contenido/lecciones/u01-l01.json', (route) => route.fulfill({ json: lesson(paso) }));

  test('un ejercicio en modo espera se aprueba con la cascada y termina la lección', async ({ page }) => {
    await withSettings(page, {});
    await serve(page, { tipo: 'ejercicio', partitura: 'oda-alegria-facil.musicxml', tempo: 72, modo: 'espera', minimo: 80 });
    await page.goto('/lecciones/u01-l01');
    await expect(blocks(page)).toHaveCount(30, { timeout: 30_000 });
    await expect(page.getByText('Toca:')).toBeVisible({ timeout: 30_000 });
    expect((await walkWithCascade(page)).stuck).toBeNull();

    await results(page).getByRole('button', { name: 'Cerrar' }).click();
    await page.getByRole('button', { name: 'Terminar lección ✓' }).click();
    await expect(page.getByRole('heading', { name: '¡Terminaste Lección de prueba!' })).toBeVisible();
  });

  test('un paso de ritmo en modo tiempo se aprueba con la cascada', async ({ page }) => {
    const notes = notesOf('public/contenido/partituras/u02-l03-negras.musicxml');
    const beatMs = 1000;
    await withSettings(page, {});
    await serve(page, { tipo: 'ritmo', partitura: 'u02-l03-negras.musicxml', tecla: 'C4', tempo: 60, minimo: 80 });
    await page.goto('/lecciones/u01-l01');
    await expect(blocks(page)).toHaveCount(notes.length, { timeout: 30_000 });
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    const start = await waitForStart(page, beatMs);
    await playAt(page, notes.map((note) => ({ midi: note.midi, at: start + note.startBeats * beatMs })));

    await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText('✓ Superado')).toBeAttached();
  });
});

test.describe('partituras propias', () => {
  const xml = (notes: string) => `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><work><work-title>De prueba</work-title></work>
<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${notes}</measure></part></score-partwise>`;
  const note = (step: string, octave: number, duration = 1) => `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>${duration}</duration><type>quarter</type></note>`;
  const upload = async (page: Page, name: string, data: Buffer) => {
    await page.goto('/partituras?vista=mias');
    await page.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/octet-stream', buffer: data });
    await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  };

  test('un MIDI importado se puede tocar completo con la cascada', async ({ page }) => {
    const midi = new Midi();
    const track = midi.addTrack();
    [60, 62, 64, 65, 67, 69, 71, 72].forEach((pitch, index) => track.addNote({ midi: pitch, time: index * 0.5, duration: 0.5 }));
    await withSettings(page, {});
    await upload(page, 'escala.mid', Buffer.from(midi.toArray()));
    await expect(blocks(page)).toHaveCount(8, { timeout: 30_000 });
    await expect(page.getByText('Toca:')).toBeVisible({ timeout: 30_000 });

    expect((await walkWithCascade(page)).stuck).toBeNull();
    await expect(results(page).locator('dt', { hasText: 'Errores' }).locator('+ dd')).toHaveText('0');
  });

  const lowNote = Buffer.from(xml(note('C', 4) + note('D', 4) + note('C', 1) + note('E', 4)));

  test('avisa las notas que no caben en el teclado', async ({ page }) => {
    await withSettings(page, {});
    await upload(page, 'grave.musicxml', lowNote);
    await expect(blocks(page)).toHaveCount(3, { timeout: 30_000 });
    await expect(host(page).getByText('1 fuera de tu teclado')).toBeVisible();
  });

  test('con 88 teclas esa nota sí cabe y no hay aviso', async ({ page }) => {
    await withSettings(page, { keyboardSize: 88 });
    await upload(page, 'grave.musicxml', lowNote);
    await expect(blocks(page)).toHaveCount(4, { timeout: 30_000 });
    await expect(host(page).getByText(/fuera de tu teclado/)).toHaveCount(0);
  });

  test('una partitura sin notas se rechaza al importarla', async ({ page }) => {
    await page.goto('/partituras?vista=mias');
    await page.locator('input[type=file]').setInputFiles({ name: 'silencio.musicxml', mimeType: 'text/xml', buffer: Buffer.from(xml('<note><rest/><duration>4</duration><type>whole</type></note>')) });
    await expect(page.locator('.text-tarde')).toBeVisible();
    await expect(page).toHaveURL(/\/partituras\?vista=mias$/);
  });

  for (const view of ['score', 'cascade'] as const) {
    test(`una nota ligada se toca una sola vez, en la vista ${view === 'score' ? 'partitura' : 'cascada'}`, async ({ page }) => {
      const tied = (type: string, duration: number) =>
        `<note><pitch><step>C</step><octave>4</octave></pitch><duration>${duration}</duration><tie type="${type}"/><type>${duration === 2 ? 'half' : 'quarter'}</type><notations><tied type="${type}"/></notations></note>`;
      await withSettings(page, { practiceView: view });
      await upload(page, 'ligada.musicxml', Buffer.from(xml(tied('start', 2) + tied('stop', 1) + note('D', 4))));
      await expect(page.getByText('Toca:')).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('p[aria-live="polite"]').first()).toContainText('Do4');

      await page.evaluate(() => {
        window.fakeMidi.send([0x90, 60, 80]);
        window.fakeMidi.send([0x90, 60, 0]);
      });
      // Sin volver a tocar el Do, ya pide el Re
      await expect(page.locator('p[aria-live="polite"]').first()).toContainText('Re4');
      await expect(liveStat(page, 'Errores')).toHaveText('0');
    });
  }

  test('el nombre más largo, Sol♯, cabe en su tecla negra', async ({ page }) => {
    const gSharp = '<note><pitch><step>G</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>';
    await withSettings(page, {});
    await upload(page, 'sostenido.musicxml', Buffer.from(xml(gSharp)));
    await expect(blocks(page)).toHaveCount(1, { timeout: 30_000 });
    await expect(blocks(page)).toHaveText('Sol♯');
    expect(await clippedLabels(page)).toEqual([]);
  });

  test('recargar una partitura propia la vuelve a abrir, aunque el perfil tarde en cargar', async ({ page }) => {
    await withSettings(page, {});
    await upload(page, 'mia.musicxml', Buffer.from(xml(note('C', 4) + note('D', 4) + note('E', 4) + note('F', 4))));
    await expect(blocks(page)).toHaveCount(4, { timeout: 30_000 });
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.reload();
      await expect(blocks(page)).toHaveCount(4, { timeout: 30_000 });
    }
    await expect(page.getByText('No encontramos esa partitura.')).toHaveCount(0);
  });

  test('una partitura leída de un PDF se abre con la cascada', async ({ page }) => {
    const json = (body: unknown) => ({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
    await page.route('http://omr.prueba/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/salud') return route.fulfill(json({ ok: true }));
      if (path === '/omr') return route.fulfill(json({ tareaId: 'uno' }));
      if (path === '/estado/uno') return route.fulfill(json({ estado: 'listo', progreso: 100 }));
      return route.fulfill(json({ musicxml: readFileSync(ODE, 'utf-8'), confianza: [1] }));
    });
    await withSettings(page, {});
    await page.goto('/partituras?vista=mias');
    await page.locator('input[type=file]').setInputFiles({ name: 'oda.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n') });
    await page.getByRole('button', { name: 'Leer partitura' }).click();
    await expect(page).toHaveURL(/\/editar$/);

    await page.goto(page.url().replace(/\/editar$/, ''));
    await expect(blocks(page)).toHaveCount(30, { timeout: 30_000 });
    await expect(page.getByText('Toca:')).toBeVisible({ timeout: 30_000 });
    expect((await walkWithCascade(page)).stuck).toBeNull();
  });
});
