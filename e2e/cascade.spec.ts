import type { Page } from '@playwright/test';
import { BEAT_MS, expect, notesOf, onBeat, openOptions, playAt, test, waitForStart } from './support';

const ODE = 'public/contenido/partituras/oda-alegria-facil.musicxml';

const blocks = (page: Page) => page.locator('[data-cascada] [data-midi]');
const current = (page: Page) => page.locator('[data-cascada] [data-state="current"]');
const results = (page: Page) => page.getByRole('region', { name: /Lo lograste|Casi/ });

async function openCascade(page: Page, score: string): Promise<void> {
  await page.goto(`/partituras/${score}`);
  // Dibujar la partitura puede tardar con la máquina ocupada corriendo otras pruebas
  await expect(page.getByText('Toca:')).toBeVisible({ timeout: 30_000 });
  await page.getByLabel('Vista').selectOption('cascade');
  await expect(page.locator('[data-cascada]')).toBeVisible();
}

test('cada nota cae justo sobre su tecla, y la que toca está sobre la línea', async ({ page }) => {
  await openCascade(page, 'barcarola-de-bit');
  await expect(blocks(page)).toHaveCount(30);

  // La entrada del teclado es animada: se mide cuando ya terminó
  await expect
    .poll(() =>
      page.evaluate(() => {
        const host = document.querySelector('[data-cascada]')!.getBoundingClientRect();
        const list = [...document.querySelectorAll<HTMLElement>('[data-cascada] [data-midi]')];
        const offsets = list.map((block) => {
          const key = document.querySelector(`[role="group"] [data-midi="${block.dataset.midi}"]`)!.getBoundingClientRect();
          const box = block.getBoundingClientRect();
          return Math.max(Math.abs(box.left - key.left), Math.abs(box.width - key.width));
        });
        const line = list.filter((block) => block.dataset.state === 'current').map((block) => Math.abs(host.bottom - block.getBoundingClientRect().bottom));
        return { columns: Math.max(...offsets) <= 1, onLine: line.length === 2 && Math.max(...line) <= 1 };
      }),
    )
    .toEqual({ columns: true, onLine: true });

  await expect(current(page).filter({ hasText: 'Do' })).toHaveAttribute('data-midi', '48');
  await expect(current(page).filter({ hasText: 'Mi' })).toHaveAttribute('data-midi', '64');
});

test('cabe en la pantalla, se recuerda al volver y se puede regresar a la partitura', async ({ page }) => {
  await openCascade(page, 'oda-alegria-facil');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);

  await page.reload();
  await expect(blocks(page)).toHaveCount(30);

  await page.getByLabel('Vista').selectOption('score');
  await expect(page.locator('[data-cascada]')).toHaveCount(0);
  await expect(page.locator('.vf-stavenote').first()).toBeVisible();
});

test('los nombres siguen lo elegido en Ajustes: Do-Re-Mi o A-B-C', async ({ page }) => {
  await openCascade(page, 'oda-alegria-facil');
  await expect(current(page)).toHaveText('Mi');

  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('data.ajustes')!);
    localStorage.setItem('data.ajustes', JSON.stringify({ ...saved, state: { ...saved.state, naming: 'abc' } }));
  });
  await page.reload();
  await expect(current(page)).toHaveText('E');
});

test('en modo espera se detiene hasta tocar la nota correcta', async ({ page }) => {
  const notes = notesOf(ODE);
  await openCascade(page, 'oda-alegria-facil');
  await expect(current(page)).toHaveAttribute('data-midi', String(notes[0].midi));

  const press = (midi: number) => page.evaluate((note) => window.fakeMidi.send([0x90, note, 80]), midi);
  const release = (midi: number) => page.evaluate((note) => window.fakeMidi.send([0x90, note, 0]), midi);

  await press(notes[0].midi + 1);
  await release(notes[0].midi + 1);
  await expect(page.getByText(/Esa fue/)).toBeVisible();
  await expect(blocks(page).first()).toHaveAttribute('data-state', 'current');

  await press(notes[0].midi);
  await release(notes[0].midi);
  await expect(blocks(page).first()).toHaveAttribute('data-state', 'played');
  await expect(blocks(page).nth(1)).toHaveAttribute('data-state', 'current');
});

// Con dos manos, acordes, repeticiones y silencios: tocando solo lo que marca la cascada se llega al final sin errores
for (const score of ['barcarola-de-bit', 'despedida-de-bit', 'u10-l04-repeticion', 'martinillo']) {
  test(`la cascada guía toda la partitura ${score} sin un solo error`, async ({ page }) => {
    await openCascade(page, score);
    const correct = page.locator('dt', { hasText: 'Correctas' }).locator('+ dd');

    for (let step = 0; step < 500 && (await results(page).count()) === 0; step++) {
      await expect.poll(async () => (await current(page).count()) + (await results(page).count())).toBeGreaterThan(0);
      if ((await results(page).count()) > 0) break;
      const before = await correct.first().textContent();
      const midis = await current(page).evaluateAll((list) => [...new Set(list.map((block) => Number((block as HTMLElement).dataset.midi)))]);
      await page.evaluate((chord) => {
        for (const midi of chord) window.fakeMidi.send([0x90, midi, 80]);
        for (const midi of chord) window.fakeMidi.send([0x90, midi, 0]);
      }, midis);
      await expect.poll(async () => (await results(page).count()) > 0 || (await correct.first().textContent()) !== before).toBe(true);
    }

    await expect(results(page)).toBeVisible();
    await expect(results(page).locator('dt', { hasText: 'Errores' }).locator('+ dd')).toHaveText('0');
  });
}

test('en modo tiempo cae al ritmo de la música y marca cada resultado', async ({ page }) => {
  const notes = notesOf(ODE).slice(0, 8);
  await openCascade(page, 'oda-alegria-facil');
  await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
  await openOptions(page);
  await page.getByLabel('Hasta').selectOption('2');
  await page.getByRole('button', { name: '▶ Empezar' }).click();
  const start = await waitForStart(page);

  // Compara dónde se ve la tercera nota con dónde debería ir según el reloj del metrónomo
  const drift = await page.evaluate(
    async ({ startAt, beatMs }) => {
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, startAt + beatMs - performance.now())));
      return new Promise<number>((resolve) => {
        requestAnimationFrame(() =>
          requestAnimationFrame((now) => {
            const host = document.querySelector('[data-cascada]')!.getBoundingClientRect();
            const list = document.querySelectorAll('[data-cascada] [data-midi]');
            const first = list[0].getBoundingClientRect();
            const third = list[2].getBoundingClientRect();
            const pixelsPerBeat = (first.top - third.top) / 2;
            const shownBeatsAway = (host.bottom - third.bottom) / pixelsPerBeat;
            resolve(Math.abs(shownBeatsAway - (2 - (now - startAt) / beatMs)));
          }),
        );
      });
    },
    { startAt: start, beatMs: BEAT_MS },
  );
  expect(drift).toBeLessThan(0.3);

  await playAt(page, notes.map((note, index) => (index === 3 ? { ...onBeat(note, start), midi: note.midi + 1 } : onBeat(note, start))));

  // Lo que todavía no llega no se marca como omitido antes de tiempo. Se revisa en cada cambio, no al final:
  // una espera normal pasaría de todos modos, porque al tocarlas dejan de estar omitidas
  const earlyMisses = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const host = document.querySelector('[data-cascada]')!;
        const observer = new MutationObserver(() => {
          const misses = host.querySelectorAll('[data-verdict="missed"]').length;
          if (misses > 0 || host.querySelectorAll('[data-verdict="on-time"]').length >= 2) {
            observer.disconnect();
            resolve(misses);
          }
        });
        observer.observe(host, { subtree: true, attributes: true, attributeFilter: ['data-verdict'] });
      }),
  );
  expect(earlyMisses).toBe(0);

  await expect(results(page)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-cascada] [data-verdict="on-time"]')).toHaveCount(7);
  await expect(page.locator('[data-cascada] [data-verdict="wrong"]')).toHaveCount(1);
  await expect(page.locator('[data-cascada] [data-verdict="wrong"]')).toContainText('✗');
});
