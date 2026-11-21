import { expect, KEYBOARD_NAME, tap, test } from './support';

test.describe('con el teclado conectado', () => {
  test('lo reconoce y escribe la nota que llega', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Ir a la pantalla de conexión/ }).click();
    await expect(page.getByRole('status')).toContainText(`Teclado conectado: ${KEYBOARD_NAME}`);

    await page.goto('/conexion?vista=nota');
    await expect(page.getByRole('status')).toHaveCount(0);
    await page.waitForFunction(() => document.querySelector('[aria-live="polite"]') !== null);
    await tap(page, 60);
    await expect(page.getByText('Última nota: Do4')).toBeAttached();
    await expect(page.getByText('Teclado MIDI', { exact: true })).toBeVisible();
  });

  test('solo cuenta el canal 1: el ritmo del acompañamiento no es del alumno', async ({ page }) => {
    await page.goto('/conexion?vista=canales');
    await expect(page.getByRole('tab', { name: /Canales/ })).toBeVisible();
    await page.waitForFunction(() => document.body.innerText.includes('Solo el canal 1'));
    await tap(page, 38, { channel: 10 });
    await expect(page.getByRole('cell', { name: 'Ritmo del acompañamiento' })).toBeVisible();

    await page.getByRole('tab', { name: 'Última nota' }).click();
    await expect(page.getByText('— —')).toBeVisible();
    await tap(page, 62);
    await expect(page.getByText('Última nota: Re4')).toBeAttached();
  });
});

test.describe('si el teclado se desconecta a media sesión', () => {
  test('avisa, y el aviso se quita solo cuando vuelve', async ({ page }) => {
    await page.goto('/libre');
    await expect(page.getByRole('link', { name: /Teclado: Conectado/ })).toBeVisible();
    await page.evaluate(() => window.fakeMidi.unplug());
    await expect(page.getByRole('alert')).toContainText('Se desconectó tu teclado');
    await expect(page.getByRole('link', { name: /Teclado: Sin teclado/ })).toBeVisible();

    await page.evaluate(() => window.fakeMidi.plugIn());
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Teclado: Conectado/ })).toBeVisible();
  });

  test('en modo tiempo detiene la pasada sin calificarla', async ({ page }) => {
    await page.goto('/partituras/oda-alegria-facil');
    await expect(page.locator('.vf-stavenote')).toHaveCount(30);
    await page.getByRole('button', { name: 'Con el pulso', exact: true }).click();
    await page.getByRole('button', { name: '▶ Empezar' }).click();
    await expect(page.getByRole('button', { name: '⏹ Detener' })).toBeVisible();

    await page.evaluate(() => window.fakeMidi.unplug());
    await expect(page.getByRole('alert')).toContainText('Se desconectó tu teclado');
    await expect(page.getByRole('button', { name: '▶ Empezar' })).toBeVisible();
    await expect(page.getByRole('region', { name: /Lo lograste|Casi/ })).toHaveCount(0);
  });
});

test.describe('con el teclado desconectado', () => {
  test.use({ midi: 'unplugged' });

  test('pide conectarlo y lo detecta en cuanto llega', async ({ page }) => {
    await page.goto('/conexion');
    await expect(page.getByRole('status')).toContainText('Conecta tu teclado por USB');
    await page.evaluate(() => window.fakeMidi.plugIn());
    await expect(page.getByRole('status')).toContainText(`Teclado conectado: ${KEYBOARD_NAME}`);
  });
});

test.describe('en un navegador sin Web MIDI', () => {
  test.use({ midi: 'unsupported' });

  test('lo avisa y deja tocar con el teclado de la computadora', async ({ page }) => {
    await page.goto('/conexion');
    await expect(page.getByRole('status')).toContainText('Tu navegador no puede leer teclados');

    await page.goto('/conexion?vista=nota');
    await expect(page.getByText('— —')).toBeVisible();
    await page.keyboard.press('KeyA');
    await expect(page.getByText('Última nota: Do4')).toBeAttached();
    await expect(page.getByText('Teclado de la computadora')).toBeVisible();
  });
});
