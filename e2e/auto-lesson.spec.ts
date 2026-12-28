import type { Page } from '@playwright/test';
import { expect, flatBit, notesOf, openOptions, playAt, tap, test, waitForStart, type ScoreNote } from './support';

// La Oda a la alegría (72 BPM, 8 compases, una mano): un nivel con dos partes de 4 compases (16 negras cada una), de 3 pasos. Escalera: 40, 50, 55, 65 y 72 BPM
const SCORE = 'public/contenido/partituras/oda-alegria-facil.musicxml';
const SECTION_BEATS = 16;

const step = (page: Page, number: number, total = 3, part = 1) => expect(page.getByText(`Nivel 1 · Parte ${part} · Paso ${number} de ${total}`)).toBeVisible();
const passed = (page: Page) => page.getByRole('region', { name: '¡Lo lograste!' });
const inSection = (notes: ScoreNote[], offsetBeats: number) => notes.filter((note) => note.startBeats >= offsetBeats && note.startBeats < offsetBeats + SECTION_BEATS);

/** En espera: toca una nota y espera a que la app la cuente antes de seguir (dos notas iguales seguidas no se confunden). */
async function tapInWait(page: Page, midi: number, correctAfter: number): Promise<void> {
  await tap(page, midi);
  await expect(page.locator('dt', { hasText: 'Correctas' }).locator('+ dd').first()).toHaveText(String(correctAfter));
}

/** Toca perfecto, con el metrónomo, las notas del tramo que empieza en `offsetBeats`, a `bpm`. El conteo ya empezó. */
async function playSection(page: Page, notes: ScoreNote[], offsetBeats: number, bpm: number): Promise<void> {
  const beatMs = 60000 / bpm;
  const start = await waitForStart(page, beatMs);
  await playAt(page, inSection(notes, offsetBeats).map((note) => ({ midi: note.midi, at: start + (note.startBeats - offsetBeats) * beatMs })));
  await expect(passed(page)).toBeVisible({ timeout: 60_000 });
}

test('lección automática: el primer paso es nota por nota, termina al final del tramo y se recuerda al volver', async ({ page }) => {
  const notes = notesOf(SCORE);
  await page.goto('/partituras/oda-alegria-facil');
  await page.getByRole('link', { name: '🎓 Aprender paso a paso' }).click();
  await expect(page.getByText('La dividí en un nivel')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Parte 1' }).getByText('compases 1–4')).toBeVisible();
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
  await expect(page.getByText('Con el pulso · 40 BPM · compases 1–4')).toBeVisible();

  // Al volver, ofrece seguir donde se quedó
  await page.reload();
  await page.getByRole('button', { name: 'Continuar: Nivel 1 · Parte 1, paso 2 ▶' }).click();
  await step(page, 2);
  await page.getByRole('button', { name: 'Paso 1: Nota por nota' }).click();
  await expect(page.getByText('✓ Superado')).toBeVisible();

  // Empezar de nuevo borra el avance, pero antes pregunta
  await page.reload();
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Empezar de nuevo' }).click();
  await step(page, 1);
  await expect(page.getByText('✓ Superado')).toBeHidden();
});

test('lección automática: un tramo despacio con metrónomo aprueba, y el segundo tramo se califica solo con sus notas', async ({ page }) => {
  const notes = notesOf(SCORE);
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Saltar paso' }).click();
  await step(page, 2, 3, 2);
  await expect(page.getByText('Con el pulso · 40 BPM · compases 5–8')).toBeVisible();
  // De la escalera se puede elegir cualquier velocidad; la última supera el paso
  // y el metrónomo arranca con ese clic
  await page.getByRole('button', { name: '72', exact: true }).click();
  await playSection(page, notes, SECTION_BEATS, 72);
  const panel = passed(page);
  const stat = (label: string) => panel.locator('dt', { hasText: label }).locator('+ dd');
  await expect(panel.getByText('100%')).toBeVisible();
  // Solo cuentan las notas de los compases 5 a 8: ninguna del primer tramo queda como omitida
  await expect(stat('A tiempo')).toHaveText(String(inSection(notes, SECTION_BEATS).length));
  await expect(stat('Omitidas')).toHaveText('0');
  await expect(page.getByText('✓ Superado')).toBeVisible();
});

test('lección automática: la escalera sube sola al lograr una velocidad y baja tras dos intentos fallidos', async ({ page }) => {
  test.slow(); // cuatro pasadas con metrónomo, a su velocidad real
  await flatBit(page);
  await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: true, narration: false }, version: 0 })));
  const notes = notesOf(SCORE);
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  const speeds = page.getByRole('group', { name: 'Velocidades del paso' });
  await expect(speeds.getByRole('button')).toHaveText(['40', '50', '55', '65', '72']);

  // Al llegar al paso el conteo empieza solo; si se detiene, la tecla más grave lo vuelve a empezar, y lo demás sigue solo
  await expect(page.getByText(/Prepárate/)).toBeVisible();
  await page.getByRole('button', { name: '⏹ Detener' }).click();
  await expect(page.getByText('o toca la tecla más grave del piano')).toBeVisible();
  await page.waitForTimeout(3500); // que los clics de antes no se confundan con los del conteo nuevo
  await tap(page, 36);
  await playSection(page, notes, 0, 40);
  await expect(page.getByText(/Sube a 50 BPM en \d…/)).toBeVisible();
  await expect(page.getByText('Con el pulso · 50 BPM · compases 1–4')).toBeVisible();
  await expect(speeds.getByRole('button')).toHaveText(['✓ 40', '50', '55', '65', '72']);

  // Una sola nota buena no alcanza: al primer intento se repite y al segundo baja
  const fail = async () => {
    const start = await waitForStart(page, 1200);
    await playAt(page, [{ midi: notes[0].midi, at: start }]);
    await expect(page.getByRole('region', { name: /Casi/ })).toBeVisible({ timeout: 60_000 });
  };
  await fail();
  await expect(page.getByText(/Otra vez en \d…/)).toBeVisible();
  await expect(page.getByRole('region', { name: /Casi/ })).toHaveCount(0);
  await fail();
  await expect(page.getByText(/Bajamos a 40 BPM en \d…/)).toBeVisible();
});

test('lección automática: en una canción propia el metrónomo arranca al llegar al paso, al elegir velocidad y al volver a entrar', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: true, narration: false }, version: 0 })));
  await page.goto('/partituras?vista=mias');
  await page.getByLabel('Elegir archivo de partitura').setInputFiles('public/contenido/partituras/martinillo.musicxml');
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  const id = /\d+$/.exec(page.url())![0];
  await page.goto(`/partituras/mias/${id}/leccion`);
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await waitForStart(page, 60000 / 40);
  await page.getByRole('button', { name: '55', exact: true }).click();
  await expect(page.getByText(/Con el pulso · 5\d BPM/)).toBeVisible();
  await expect(page.getByRole('button', { name: '⏹ Detener' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^(Continuar|Empezar)/ }).first().click();
  await expect(page.getByText(/Prepárate/)).toBeVisible();
});

test('lección automática: con el avance automático apagado, el metrónomo espera a Empezar', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: false }, version: 0 })));
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await expect(page.getByText('Toca: Mi4')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('button', { name: '▶ Empezar' })).toBeVisible();
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  await expect(page.getByText(/Prepárate/)).toBeVisible();
});

test('lección automática: lo que ya habías superado antes de la escalera no se pierde', async ({ page }) => {
  const old = ['1-4-both-espera-100', '1-4-both-tiempo-60', '1-4-both-tiempo-85', '5-8-both-espera-100', '5-8-both-tiempo-60', '5-8-both-tiempo-85', '1-8-both-tiempo-80', '1-8-both-tiempo-100'];
  await page.addInitScript((signature) => {
    const key = 'data:leccion-auto:1:oda-alegria-facil';
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify({ signature, index: 1, results: { 0: { stars: 3, precision: 1 }, 1: { stars: 3, precision: 1 }, 3: { stars: 3, precision: 1 } } }));
  }, old.join('|'));
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('button', { name: 'Continuar: Nivel 1 · Parte 1, paso 2 ▶' }).click();
  await step(page, 2);
  await page.getByRole('button', { name: '🗺 Niveles' }).click();
  await page.getByRole('region', { name: 'Parte 2' }).getByRole('button', { name: 'Nota por nota' }).click();
  await step(page, 1, 3, 2);
  await expect(page.getByText('✓ Superado')).toBeVisible();
});

test('lección automática a dos manos: nota por nota con la mano izquierda solo pide sus notas', async ({ page }) => {
  await page.goto('/partituras/martinillo/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await step(page, 1, 7);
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

test('con una mano, la nota que llega mientras se saltan las de la otra no se pierde', async ({ page }) => {
  await page.goto('/partituras/martinillo/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await page.getByRole('button', { name: 'Saltar paso' }).click();
  await expect(page.getByText('Toca: Do3')).toBeVisible();
  // En cuanto se cuenta la primera, antes de que el cursor llegue a la siguiente de la izquierda, toca otra vez
  await page.evaluate(() => {
    const count = [...document.querySelectorAll('dt')].find((term) => term.textContent === 'Correctas')!.nextElementSibling!;
    const observer = new MutationObserver(() => {
      observer.disconnect();
      window.fakeMidi.send([0x90, 48, 80]);
      window.fakeMidi.send([0x90, 48, 0]);
    });
    observer.observe(count, { childList: true, characterData: true, subtree: true });
  });
  await tap(page, 48);
  await expect(page.locator('dt', { hasText: 'Correctas' }).locator('+ dd').first()).toHaveText('2');
});

test('mapa de niveles: una pestaña por nivel, se entra directo a cualquier parte y al volver marca lo hecho', async ({ page }) => {
  const notes = notesOf(SCORE);
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await expect(page.getByRole('tab')).toHaveText(['Nivel 1', 'Toda la canción']);
  await page.getByRole('tab', { name: 'Toda la canción' }).click();
  await expect(page.getByRole('button', { name: 'De memoria y a tiempo' })).toBeVisible();
  await page.getByRole('tab', { name: 'Nivel 1' }).click();
  const part = page.getByRole('region', { name: 'Parte 2' });
  await part.getByRole('button', { name: 'Nota por nota' }).click();
  await step(page, 1, 3, 2);
  // Antes de que se ilumine la primera tecla, la partitura todavía se está dibujando y las notas no cuentan
  await expect(page.locator('[role="group"] [data-expected]')).toBeVisible();
  for (const [index, note] of inSection(notes, SECTION_BEATS).entries()) await tapInWait(page, note.midi, index + 1);
  await expect(passed(page)).toBeVisible();
  await page.getByRole('button', { name: '🗺 Niveles' }).click();
  await expect(part.getByText('1 de 3')).toBeVisible();
});

test('la primera tecla de una parte se ilumina hasta que ya cuenta: tocarla en ese instante no se pierde', async ({ page }) => {
  const notes = inSection(notesOf(SCORE), SECTION_BEATS);
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await expect(page.getByRole('region', { name: 'Parte 2' })).toBeVisible();
  // La partitura se dibuja antes de que se lean sus notas (la segunda descarga tarda), y se toca en cuanto se ilumina una tecla
  await page.evaluate((midi) => {
    const original = window.fetch;
    let requests = 0;
    window.fetch = async (...args) => {
      if (String(args[0]).endsWith('.musicxml') && ++requests === 2) await new Promise((resolve) => setTimeout(resolve, 2500));
      return original(...args);
    };
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[role="group"] [data-expected]')) return;
      observer.disconnect();
      window.fakeMidi.send([0x90, midi, 80]);
      window.fakeMidi.send([0x90, midi, 0]);
    });
    observer.observe(document.body, { childList: true, attributes: true, subtree: true });
  }, notes[0].midi);
  await page.getByRole('region', { name: 'Parte 2' }).getByRole('button', { name: 'Nota por nota' }).click();
  await expect(page.locator('dt', { hasText: 'Correctas' }).locator('+ dd').first()).toHaveText('1');
  for (const [index, note] of notes.slice(1).entries()) await tapInWait(page, note.midi, index + 2);
  await expect(passed(page).locator('dt', { hasText: 'Errores' }).locator('+ dd')).toHaveText('0');
});

/** Oda a la alegría con la parte 1 ya superada. */
async function withFirstPart(page: Page): Promise<void> {
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await step(page, 1);
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.startsWith('data:leccion-auto:'))!;
    const saved = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...saved, results: { 0: { stars: 3, precision: 1 } } }));
  });
  await page.reload();
}

test('compás de entrada: la parte nueva empieza en el último compás aprendido, que se ve tenue y no cuenta', async ({ page }) => {
  const all = notesOf(SCORE);
  const entry = all.filter((note) => note.startBeats >= 12 && note.startBeats < 16);
  const fresh = inSection(all, SECTION_BEATS);
  await withFirstPart(page);
  const part = page.getByRole('region', { name: 'Parte 2' });
  await part.getByRole('button', { name: 'Nota por nota' }).click();
  await expect(page.getByText('Entras desde el compás 4, que ya te sabes: ahí no se califica.')).toBeVisible();
  await expect(page.locator('[data-entrada]')).toBeVisible();
  await expect(page.getByText('Ya te lo sabes')).toBeVisible();
  // En la entrada, ni el error ni los aciertos suman
  await tap(page, 37);
  await expect(page.getByText(/Esa fue/)).toBeVisible();
  for (const note of entry) await tapInWait(page, note.midi, 0);
  for (const [index, note] of fresh.entries()) await tapInWait(page, note.midi, index + 1);
  await expect(passed(page).getByText('100%')).toBeVisible();

  // De memoria, la entrada se queda a la vista y lo nuevo se nubla
  await page.getByRole('button', { name: '🗺 Niveles' }).click();
  await part.getByRole('button', { name: 'De memoria' }).click();
  await expect(page.getByText('Empiezas aquí')).toBeVisible();
  await expect(page.getByText('Ya te lo sabes')).toBeVisible();
  for (let i = 0; i < 3; i++) await tap(page, 37);
  await expect(page.getByText(/Esa fue .* Busca/)).toBeVisible();
  await expect(page.getByRole('button', { name: '💡 No me acuerdo' })).toBeDisabled();
  for (const note of entry) await tapInWait(page, note.midi, 0);
  await expect(page.getByText('Sigue de memoria…')).toBeVisible();
  for (const [index, note] of fresh.entries()) await tapInWait(page, note.midi, index + 1);
  await expect(passed(page).getByText('100%')).toBeVisible();
  await expect(page.getByText(/Te quedaste en blanco/)).toHaveCount(0);
});

test('compás de entrada: con el metrónomo se toca, pero solo se califica lo nuevo', async ({ page }) => {
  const fresh = inSection(notesOf(SCORE), SECTION_BEATS);
  await withFirstPart(page);
  await page.getByRole('region', { name: 'Parte 2' }).getByRole('button', { name: 'Cada vez más rápido' }).click();
  await page.getByRole('button', { name: '72', exact: true }).click();
  const beatMs = 60000 / 72;
  const start = await waitForStart(page, beatMs);
  // La entrada se deja sin tocar: no baja la calificación
  await playAt(page, fresh.map((note) => ({ midi: note.midi, at: start + (note.startBeats - 12) * beatMs })));
  await expect(passed(page)).toBeVisible({ timeout: 60_000 });
  await expect(passed(page).getByText('100%')).toBeVisible();
  await expect(passed(page).locator('dt', { hasText: 'Omitidas' }).locator('+ dd')).toHaveText('0');
});

test('de memoria: primero se ve, al tocar se nubla y se despeja lo tocado; si te quedas en blanco la app la da y dice en qué compás', async ({ page }) => {
  const notes = inSection(notesOf(SCORE), 0);
  await page.goto('/partituras/oda-alegria-facil/leccion');
  await page.getByRole('region', { name: 'Parte 1' }).getByRole('button', { name: 'De memoria' }).click();
  await step(page, 3);
  await expect(page.getByText('Empiezas en: Mi4')).toBeVisible();
  await expect(page.getByText('Empiezas aquí')).toBeVisible();
  // El área nublada, en píxeles: antes de empezar, solo lo que no es de esta parte
  const fogged = () => page.locator('[data-niebla]').evaluateAll((boxes) => boxes.reduce((sum, box) => sum + box.clientWidth * box.clientHeight, 0));
  const shot = (name: string) => page.waitForTimeout(700).then(() => page.screenshot({ path: `.playwright/memoria/${name}.png` }));
  const outside = await fogged();
  await shot('1-antes');
  const help = page.getByRole('button', { name: '💡 No me acuerdo' });
  await expect(help).toBeDisabled();
  await tapInWait(page, notes[0].midi, 1);
  await expect(page.getByText('Empiezas aquí')).toBeHidden();
  const started = await fogged();
  expect(started).toBeGreaterThan(outside);
  for (let i = 1; i < 5; i++) await tapInWait(page, notes[i].midi, i + 1);
  await expect(page.getByText('Sigue de memoria…')).toBeVisible();
  expect(await fogged()).toBeLessThan(started);
  await expect(page.getByRole('list', { name: 'Avance' }).locator('[aria-current]')).toHaveAccessibleName('Compás 2');
  await shot('2-tocando');
  // Las flechas no adelantan: sería hacer trampa
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Sigue de memoria…')).toBeVisible();
  await help.click();
  await expect(page.getByText(/Sigue: (Do|Re|Mi|Fa|Sol|La|Si)/)).toBeVisible();
  await shot('3-ayuda');
  for (let i = 5; i < notes.length; i++) await tapInWait(page, notes[i].midi, i + 1);
  await expect(passed(page).getByText('Te quedaste en blanco en el compás 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Ver dónde' }).click();
  await expect(page.locator('[data-blanco]')).toBeVisible();
  await expect(page.locator('[data-niebla]')).toHaveCount(0);
  await shot('4-donde');
  await page.getByRole('button', { name: 'Volver al resultado' }).click();
  await expect(passed(page)).toBeVisible();
});

test('de memoria con las notas que caen: lo nublado solo dice cuándo, no qué tecla', async ({ page }) => {
  const notes = inSection(notesOf(SCORE), 0);
  await page.goto('/partituras/oda-alegria-facil');
  await page.getByLabel('De memoria (sin ver)').check();
  await page.getByRole('combobox', { name: 'Vista' }).selectOption({ label: 'Notas que caen' });
  const cascade = page.locator('[data-cascada]');
  await expect(cascade.getByText('Empiezas aquí')).toBeVisible();
  await expect(cascade.locator('[data-niebla]')).toHaveCount(0);
  await page.waitForTimeout(700);
  await page.screenshot({ path: '.playwright/memoria/5-cascada-antes.png' });
  await tapInWait(page, notes[0].midi, 1);
  await expect(cascade.locator('[data-state="upcoming"], [data-state="current"]')).toHaveCount(0);
  await expect(cascade.locator('[data-niebla]').first()).toBeAttached();
  await page.waitForTimeout(700);
  await page.screenshot({ path: '.playwright/memoria/6-cascada-tocando.png' });
  await page.getByRole('button', { name: '💡 No me acuerdo' }).click();
  await expect(cascade.locator(`[data-state="current"][data-midi="${notes[1].midi}"]`)).toBeVisible();
});

test('de memoria: después de 10 segundos sin tocar, o de 3 equivocadas, la app da la nota sola', async ({ page }) => {
  const notes = inSection(notesOf(SCORE), 0);
  await page.goto('/partituras/oda-alegria-facil');
  await page.getByLabel('De memoria (sin ver)').check();
  await tapInWait(page, notes[0].midi, 1);
  for (let i = 0; i < 3; i++) await tap(page, 37);
  await expect(page.getByText('Sigue: ')).toBeVisible();
  await tapInWait(page, notes[1].midi, 2);
  await expect(page.getByText('Sigue de memoria…')).toBeVisible();
  await expect(page.getByText('Sigue: ')).toBeVisible({ timeout: 13_000 });
});

const DO = [48, 52, 55];
const SOL = [43, 47, 50];

/** Cuatro compases a dos manos: la izquierda cambia de Do a Sol en el compás 3. */
const chordSong = () => {
  const step = (midi: number) => `<pitch><step>${{ 0: 'C', 2: 'D', 4: 'E', 7: 'G', 11: 'B' }[midi % 12]}</step><octave>${Math.floor(midi / 12) - 1}</octave></pitch>`;
  const whole = (midi: number, staff: number, chord = false) => `<note>${chord ? '<chord/>' : ''}${step(midi)}<duration>4</duration><voice>${staff}</voice><type>whole</type><staff>${staff}</staff></note>`;
  const measure = (number: number, left: number[]) =>
    `<measure number="${number}">${number === 1 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>' : ''}${whole(64, 1)}<backup><duration>4</duration></backup>${left.map((midi, i) => whole(midi, 2, i > 0)).join('')}</measure>`;
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><work><work-title>Acordes</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${[DO, DO, SOL, SOL].map((left, i) => measure(i + 1, left)).join('')}</part></score-partwise>`;
};

test('reiniciar o marcar De memoria antes de que cargue la partitura no rompe la práctica', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/oda-alegria-facil.musicxml', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/partituras/oda-alegria-facil');
  await expect(page.getByText('Cargando partitura…')).toBeVisible();
  await page.getByLabel('De memoria (sin ver)').check();
  await page.getByLabel('De memoria (sin ver)').uncheck();
  release();
  // Un error no atrapado también hace fallar la prueba (support.ts)
  await expect(page.getByText('Toca: Mi4')).toBeVisible();
  await tapInWait(page, 64, 1);
});

test('cambios de posición: pausa para mover la mano, se acorta, y al final sin ver las teclas', async ({ page }) => {
  await flatBit(page);
  await page.goto('/partituras?vista=mias');
  await page.getByLabel('Elegir archivo de partitura').setInputFiles({ name: 'acordes.musicxml', mimeType: 'application/xml', buffer: Buffer.from(chordSong()) });
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await page.goto(`${page.url()}/leccion`);
  await page.getByRole('button', { name: 'Mano izquierda, cambios de posición' }).click();
  await expect(page.getByText('La mano izquierda cambia de acorde.')).toBeVisible();
  await expect(page.getByText('Llega a · compás 3')).toBeVisible();
  const round = page.getByRole('list', { name: 'Vueltas' }).locator('[aria-current]');
  const pause = page.getByText('Pausa: mueve la mano y colócala sin tocar');
  const chord = (notes: number[]) =>
    page.evaluate((all) => {
      for (const note of all) window.fakeMidi.send([0x90, note, 80]);
      for (const note of all) window.fakeMidi.send([0x90, note, 0]);
    }, notes);

  for (const name of ['Con pausa larga', 'Con pausa corta', 'Sin pausa', 'Sin ver las teclas']) {
    await expect(round).toHaveText(name);
    await expect(page.getByText('¿?')).toHaveCount(name === 'Sin ver las teclas' ? 2 : 0);
    await chord(DO);
    if (name.startsWith('Con')) {
      await expect(pause).toBeVisible();
      await chord([40]); // rozar una tecla al mover la mano no cuenta
      await expect(pause).toBeHidden();
    } else await expect(page.getByText(name === 'Sin pausa' ? 'Toca: ' : 'Ahora llega sin ver las teclas')).toBeVisible();
    await chord(SOL);
  }
  const panel = passed(page);
  await expect(panel).toBeVisible();
  await expect(panel.locator('dt', { hasText: 'Errores' }).locator('+ dd')).toHaveText('0');
  await expect(page.getByText('✓ Superado')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente ▶' }).click();
  await expect(page.getByText('Mano izquierda, despacio')).toBeVisible();
});

test('con el pulso se puede elegir cualquier BPM', async ({ page }) => {
  await page.goto('/partituras/oda-alegria-facil');
  await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
  const bpm = page.getByLabel('Pulsos por minuto');
  await expect(bpm).toHaveValue('72');
  await page.getByRole('button', { name: 'Más lento' }).click();
  await expect(bpm).toHaveValue('67');
  await bpm.fill('53');
  await bpm.press('Enter');
  await expect(bpm).toHaveValue('53');
  await bpm.fill('nada');
  await bpm.press('Enter');
  await expect(bpm).toHaveValue('53');
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  await waitForStart(page, 60000 / 53);
  await expect(bpm).toBeDisabled();
  await page.getByRole('button', { name: '⏹ Detener' }).click();
  await page.getByRole('button', { name: 'Volver a 72 BPM' }).click();
  await expect(bpm).toHaveValue('72');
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
