import type { Page } from '@playwright/test';
import { expect, tap, tapAll, test, THREE_GROUPS, TWO_GROUPS } from './support';

const HIGHEST = 96;
const LOWEST = 36;

/** Una voz instalada de mentira que tarda 400 ms en decir cualquier cosa, y lo que fue diciendo. */
async function withVoice(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // Con el Bit plano: el navegador de las pruebas no tiene tarjeta gráfica, y preparar el 3D congela la página más que los
    // tres segundos de la cuenta. Con la tarjeta de una laptop no pasa.
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith('webgl') ? null : Reflect.apply(getContext, this, [kind, ...rest]);
    } as typeof getContext;
    localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: true, narration: true }, version: 0 }));
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    const synth = Object.assign(new EventTarget(), {
      getVoices: () => [{ name: 'Microsoft Raul', lang: 'es-MX', localService: true }],
      cancel: () => {},
      speak: (utterance: { text: string; onstart?: () => void; onend?: () => void }) => {
        spoken.push(utterance.text);
        setTimeout(() => utterance.onstart?.(), 50);
        setTimeout(() => utterance.onend?.(), 400);
      },
    });
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class { constructor(public text: string) {} } });
  });
}
const spoken = (page: Page) => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.length);
const step = (page: Page, number: number) => expect(page.getByText(`Paso ${number} de`)).toBeVisible();

test('la lección 1.1 se completa solo con el piano, sin un solo clic', async ({ page }) => {
  await withVoice(page);
  await page.goto('/lecciones/u01-l01');

  // Bit termina de hablar, cuenta tres y avanza solo
  await expect(page.getByText(/Sigue en [123]…/)).toBeVisible();
  await step(page, 2);
  await tap(page, 60);
  await step(page, 3);

  // La tecla más grave repite la explicación; la más aguda no espera a que termine la cuenta
  const before = await spoken(page);
  await tap(page, LOWEST);
  await expect.poll(() => spoken(page)).toBeGreaterThan(before);
  await tap(page, HIGHEST);
  await step(page, 4);
  await tap(page, 61);
  await step(page, 5);
  await tap(page, HIGHEST);
  await step(page, 6);
  await tapAll(page, [61, 63]);
  await step(page, 7);
  await tapAll(page, [66, 68, 70]);
  await step(page, 8);
  await tapAll(page, TWO_GROUPS);
  await step(page, 9);
  await tapAll(page, THREE_GROUPS);
  await step(page, 10);
  await expect(page.getByRole('heading', { name: '¡Terminaste Conoce tu teclado!' })).toBeVisible();

  // Y de ahí a la siguiente lección
  await tap(page, HIGHEST);
  await expect(page.getByRole('heading', { name: /Lección 1\.2/ })).toBeVisible();
});

test('«Quedarme aquí» detiene el avance, y regresar a un paso hecho no brinca', async ({ page }) => {
  await withVoice(page);
  await page.goto('/lecciones/u01-l01');
  await page.getByRole('button', { name: 'Quedarme aquí' }).click();
  await page.waitForTimeout(4000);
  await step(page, 1);
  await page.getByRole('button', { name: 'Siguiente ▶' }).click();
  await tap(page, 60);
  await step(page, 3);
  await page.getByRole('button', { name: '◀ Anterior' }).click();
  await page.waitForTimeout(4000);
  await step(page, 2);
});

test('las preguntas se contestan con el piano', async ({ page }) => {
  await withVoice(page);
  // La Unidad 1 completa, para abrir la lección 2.1 con sus preguntas
  const now = Date.now();
  const lessons = ['u01-l01', 'u01-l02', 'u01-l03', 'u01-l04'].map((leccionId) => ({ leccionId, completada: true, mejorPrecision: 1, estrellas: 3, intentos: 1, fechaPrimera: now, fechaUltima: now }));
  const backup = { app: 'data', version: 1, perfil: { nombre: 'Alumno', avatar: 'oso' }, progreso: lessons, intentos: [], logros: [], sesiones: [] };
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'respaldo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText('Progreso importado.')).toBeVisible();

  await page.goto('/lecciones/u02-l01');
  // Las tres explicaciones pasan solas
  await expect(page.getByRole('button', { name: 'En línea' })).toBeVisible({ timeout: 60_000 });
  await tap(page, 62); // Re: la segunda opción, que no es
  await expect(page.getByText('Casi. Intenta otra vez.')).toBeVisible();
  await tap(page, 60); // Do: la primera
  await expect(page.getByText('✓ ¡Correcto!')).toBeVisible();
  await step(page, 5);
});
