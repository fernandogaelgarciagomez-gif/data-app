import { expect, test } from './support';

// Un celular parado y uno acostado (docs/07-pantallas.md)
const UPRIGHT = { width: 390, height: 844 };
const SIDEWAYS = { width: 844, height: 390 };
const SCORE = '/partituras/oda-alegria-facil';

test.describe('en un celular', () => {
  test.use({ viewport: UPRIGHT, hasTouch: true });

  test('las secciones van abajo y Ajustes se alcanza a ver', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Secciones' }).filter({ hasText: 'Más' });
    await nav.getByRole('link', { name: 'Canciones' }).click();
    await expect(page.getByRole('heading', { name: 'Canciones' })).toBeInViewport();
    await nav.getByRole('button', { name: 'Más' }).click();
    await nav.getByRole('link', { name: 'Progreso' }).click();
    await expect(page).toHaveURL(/\/progreso$/);
    await expect(page.getByRole('link', { name: 'Ajustes' })).toBeInViewport({ ratio: 1 });
  });

  test('en una lección el teclado se recorre por octavas', async ({ page }) => {
    await page.goto('/lecciones/u01-l01');
    const keyboard = page.getByRole('group', { name: 'Teclado virtual' });
    await expect(keyboard.locator('[data-midi="60"]')).toBeVisible();
    expect((await keyboard.locator('[data-midi="60"]').boundingBox())!.width).toBeGreaterThan(30);
    await page.getByRole('button', { name: 'Graves' }).click();
    await expect(keyboard.locator('[data-midi="48"]')).toBeVisible();
    for (let i = 0; i < 6 && (await page.getByRole('button', { name: 'Agudas' }).isEnabled()); i++) await page.getByRole('button', { name: 'Agudas' }).click();
    await expect(keyboard.locator('[data-midi="96"]')).toBeVisible();
  });

  test('las notas que caen quedan sobre sus teclas y el panel se abre encima', async ({ page }) => {
    await page.goto(SCORE);
    await page.getByRole('button', { name: 'Abrir el panel' }).click();
    await page.getByLabel('Vista').selectOption({ label: 'Notas que caen' });
    await page.getByRole('button', { name: 'Plegar el panel' }).click();
    const block = page.locator('[data-cascada] [data-midi="64"]').first();
    await expect(block).toBeAttached();
    await expect
      .poll(async () => Math.abs((await block.boundingBox())!.x - (await page.locator('[role="group"] [data-midi="64"]').boundingBox())!.x))
      .toBeLessThan(2);
  });
});

for (const [name, viewport] of [['parado', UPRIGHT], ['acostado', SIDEWAYS]] as const) {
  test.describe(`celular ${name}`, () => {
    test.use({ viewport, hasTouch: true });

    test('se ven la nota actual y el teclado, y tocar la correcta avanza', async ({ page }) => {
      await page.goto(SCORE);
      const cursor = page.locator('img[id^="cursorImg"]');
      await expect(cursor).toBeInViewport({ ratio: 0.95 });
      const key = page.locator('[role="group"] [data-expected]');
      await expect(key).toBeInViewport({ ratio: 1 });
      expect((await key.boundingBox())!.width).toBeGreaterThan(20);
      const before = (await cursor.boundingBox())!.x;
      await key.click({ position: { x: 8, y: 60 } });
      await expect.poll(async () => (await cursor.boundingBox())!.x).toBeGreaterThan(before);
    });
  });
}

for (const [name, viewport] of [['parado', { width: 360, height: 640 }], ['acostado', { width: 740, height: 320 }]] as const) {
  test.describe(`celular chico ${name}`, () => {
    test.use({ viewport, hasTouch: true });

    test('en Tocar libre el pentagrama completo se ve arriba del teclado', async ({ page }) => {
      await page.goto('/ejercicios?vista=libre');
      const key = page.locator('[role="group"] [data-midi="64"]');
      await expect(key).toBeInViewport({ ratio: 1 });
      const box = (await key.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height - 8);
      await expect(page.locator('.vf-stavenote')).toHaveCount(1);
      const staff = page.locator('.tarjeta svg:has(.vf-stavenote)');
      await expect(staff).toBeInViewport({ ratio: 1 });
      const bottom = async (locator: typeof staff) => {
        const area = (await locator.boundingBox())!;
        return area.y + area.height;
      };
      const card = page.locator('.tarjeta', { has: page.locator('.vf-stavenote') });
      expect(await bottom(staff), 'la tarjeta no corta la clave de Fa').toBeLessThanOrEqual((await bottom(card)) + 1);
      expect(await bottom(card)).toBeLessThanOrEqual((await page.getByRole('group', { name: 'Teclado virtual' }).boundingBox())!.y);
    });
  });
}

test('en Ligeros nada se anima solo, y en la laptop el borde de las tarjetas está quieto', async ({ page }) => {
  await page.goto('/ajustes?vista=pantalla');
  const spinning = () => page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'girar').length);
  await page.mouse.move(0, 0);
  expect(await spinning()).toBe(0);
  await page.getByRole('button', { name: 'Ligeros' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-efectos', 'ligeros');
  const floor = () => page.evaluate(() => document.getAnimations().filter((a) => ['avanzar-piso', 'nebulosa'].includes((a as CSSAnimation).animationName)).length);
  expect(await floor()).toBe(0);
});
