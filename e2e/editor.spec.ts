import type { Locator, Page } from '@playwright/test';
import { expect, flatBit, test } from './support';

// Editor de corrección (docs/modulos/06-importar.md): notas que caen, deshacer y ayudas al corregir.
type Bar = string[];
const A: Bar = ['C4', 'D4', 'E4', 'F4'];
const B: Bar = ['G4', 'F4', 'E4', 'D4'];

/** Una canción en negras, solo mano derecha. */
const song = (...bars: Bar[]) => {
  const note = (name: string) => `<note><pitch><step>${name[0]}</step>${name.includes('#') ? '<alter>1</alter>' : ''}<octave>${name.at(-1)}</octave></pitch><duration>1</duration><type>quarter</type></note>`;
  const measure = (notes: Bar, i: number) =>
    `<measure number="${i + 1}">${i === 0 ? '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' : ''}${notes.map(note).join('')}</measure>`;
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><work><work-title>Prueba</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${bars.map(measure).join('')}</part></score-partwise>`;
};

async function openEditor(page: Page, xml: string): Promise<void> {
  await flatBit(page);
  await page.goto('/partituras?vista=mias');
  await page.getByLabel('Elegir archivo de partitura').setInputFiles({ name: 'prueba.musicxml', mimeType: 'application/xml', buffer: Buffer.from(xml) });
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await page.getByRole('link', { name: '✎ Corregir' }).click();
  await page.getByRole('button', { name: 'Notas que caen' }).click();
  await expect(page.locator('[data-nota]').first()).toBeVisible();
  // El teclado entra con una animación
  await page.waitForTimeout(700);
}

const note = (page: Page, name: string, measure: number) => page.getByRole('button', { name: new RegExp(`^${name}, mano \\w+, compás ${measure}(,|$)`) });

async function drag(page: Page, from: Locator, dx: number, dy: number, edge = false): Promise<void> {
  const box = (await from.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = edge ? box.y + 3 : box.y + box.height * 0.6;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

test('notas que caen: arrastrar cambia la nota o su tiempo, la orilla la alarga y un hueco agrega; se deshace y se guarda', async ({ page }) => {
  await openEditor(page, song(A, B));
  const box = (await note(page, 'Do4', 1).boundingBox())!;
  const beat = box.y - (await note(page, 'Re4', 1).boundingBox())!.y;
  await expect(page.getByText('No hay notas dudosas.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeDisabled();

  // A un lado: una tecla blanca más
  await drag(page, note(page, 'Fa4', 1), box.width, 0);
  await expect(note(page, 'Sol4', 1)).toHaveAttribute('aria-pressed', 'true');
  await expect(note(page, 'Fa4', 1)).toHaveCount(0);
  await page.getByRole('button', { name: '↶ Deshacer' }).click();
  await expect(note(page, 'Fa4', 1)).toBeVisible();
  await page.keyboard.press('Control+y');
  await expect(note(page, 'Sol4', 1)).toBeVisible();
  await page.keyboard.press('Control+z');

  // Arriba, al tiempo de la que sigue: hacen un acorde
  await drag(page, note(page, 'Do4', 1), 0, -beat);
  await expect(note(page, 'Do4', 1)).toHaveAttribute('data-index', '0');
  await expect(note(page, 'Re4', 1)).toHaveAttribute('data-index', '0');

  // Se acorta por la orilla, y no pasa de la nota que sigue
  await drag(page, note(page, 'Mi4', 1), 0, beat / 2, true);
  await expect(page.getByLabel('Duración')).toHaveValue('0.5');
  await page.getByLabel('Duración').selectOption('2');
  await expect(page.getByLabel('Duración')).toHaveValue('1');
  await expect(page.getByText('Llega hasta la nota que sigue.', { exact: false })).toBeVisible();

  // Un toque en un hueco, en la columna del Si, junto al inicio
  const track = (await page.locator('[data-pista]').boundingBox())!;
  await page.mouse.click(box.x + box.width * 6.5, track.y + track.height - beat * 0.3);
  await expect(note(page, 'Si4', 1)).toBeVisible();
  await page.screenshot({ path: '.playwright/editor/1-cascada.png' });
  await page.keyboard.press('Delete');
  await expect(note(page, 'Si4', 1)).toHaveCount(0);

  // Con el teclado de la computadora: ← la nota, ↑ el tiempo
  await note(page, 'Sol4', 2).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect(note(page, 'Sol♯4', 2)).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await page.getByRole('link', { name: '✎ Corregir' }).click();
  await page.getByRole('button', { name: 'Notas que caen' }).click();
  await expect(note(page, 'Sol♯4', 2)).toBeVisible();
  await expect(note(page, 'Re4', 1)).toHaveAttribute('data-index', '0');
});

test('ayudas: ofrece el mismo cambio en los pasajes iguales y señala la nota dudosa con su arreglo', async ({ page }) => {
  await openEditor(page, song(A, B, A, ['C4', 'D4', 'D#4', 'F4'], A));
  // La nota distinta del compás 4
  await expect(page.getByText('Compás 4: en los pasajes iguales va Mi4, no Re♯4.')).toBeVisible();
  await page.getByText('Compás 4: en los pasajes iguales').click();
  await expect(note(page, 'Re♯4', 4)).toBeInViewport();
  await page.waitForTimeout(400);
  await page.screenshot({ path: '.playwright/editor/2-dudosa.png' });
  await page.getByRole('button', { name: 'Cambiar a Mi4' }).click();
  await expect(note(page, 'Mi4', 4)).toBeVisible();
  await expect(page.getByText('No hay notas dudosas.', { exact: false })).toBeVisible();

  // Un cambio en el compás 1 se ofrece para los otros tres
  await page.getByRole('combobox', { name: 'Compás' }).selectOption('1');
  await note(page, 'Fa4', 1).click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Este pasaje sale igual en otros 3 compases (3, 4, 5).')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: '.playwright/editor/3-repetido.png' });
  await page.getByRole('button', { name: 'Cambiar también los otros 3' }).click();
  await expect(page.getByText('Este pasaje sale igual', { exact: false })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Compás' }).selectOption('5');
  await expect(note(page, 'Sol4', 5)).toBeVisible();
  // Todo junto se deshace de una vez
  await page.getByRole('button', { name: '↶ Deshacer' }).click();
  await expect(note(page, 'Fa4', 5)).toBeVisible();

  // «Solo este»: queda distinto porque así se quiso, y no se marca como duda
  await page.getByRole('combobox', { name: 'Compás' }).selectOption('3');
  await note(page, 'Do4', 3).click();
  await page.keyboard.press('ArrowLeft');
  await page.getByRole('button', { name: 'Solo este' }).click();
  await expect(note(page, 'Si3', 3)).toBeVisible();
  await expect(page.getByText('Compás 3:', { exact: false })).toHaveCount(0);
});

test('«Así está bien» quita la duda sin cambiar la nota', async ({ page }) => {
  await openEditor(page, song(A, A, ['C4', 'D4', 'D#4', 'F4']));
  await page.getByRole('button', { name: 'Así está bien' }).click();
  await expect(page.getByText('No hay notas dudosas.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: '↶ Deshacer' })).toBeDisabled();
});

test('escuchar mueve la vista con la música y se puede detener', async ({ page }) => {
  await openEditor(page, song(A, B, A, B, A, B));
  const list = page.locator('[data-editor-cascada]');
  const top = () => list.evaluate((element) => element.scrollTop);
  const before = await top();
  await page.getByRole('button', { name: '▶ Escuchar' }).click();
  await expect.poll(top).toBeLessThan(before - 40);
  await page.getByRole('button', { name: '■ Detener' }).click();
  const stopped = await top();
  await page.waitForTimeout(400);
  expect(await top()).toBe(stopped);
});

test('en la vista de partitura, alargar una nota no recorre las demás y también se deshace', async ({ page }) => {
  await openEditor(page, song(A, B));
  await page.getByRole('button', { name: 'Partitura', exact: true }).click();
  await expect(page.locator('.vf-stavenote').first()).toBeVisible();
  await page.getByRole('button', { name: /^Do4\s*Negra/ }).click();
  await page.keyboard.press('2');
  await expect(page.getByRole('button', { name: /^Do4\s*Corchea/ })).toBeVisible();
  await page.keyboard.press('4');
  await expect(page.getByRole('button', { name: /^Do4\s*Negra/ })).toBeVisible();
  await expect(page.getByText('Llega hasta la nota que sigue.', { exact: false })).toBeVisible();
  // La partitura se vuelve a dibujar con el cambio, y los controles no la aplastan
  await expect(page.locator('.vf-stavenote').first()).toBeInViewport({ ratio: 0.9 });
  expect((await page.locator('section.tarjeta').first().boundingBox())!.height).toBeGreaterThan(140);
  await page.screenshot({ path: '.playwright/editor/4-partitura.png' });
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeDisabled();
});

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });
    test('el editor de notas que caen se puede usar en un celular', async ({ page }) => {
      await openEditor(page, song(A, B, A, ['C4', 'D4', 'D#4', 'F4']));
      await note(page, 'Mi4', 1).click();
      await expect(page.getByRole('group', { name: 'Nota elegida' })).toBeVisible();
      await expect(note(page, 'Mi4', 1)).toBeInViewport({ ratio: 0.9 });
      // Se ven un compás y las teclas donde caen, sin desplazar la página
      const lane = (await page.locator('[data-editor-cascada]').boundingBox())!;
      expect(lane.height).toBeGreaterThan(viewport.height > 500 ? 220 : 90);
      expect(lane.y + lane.height).toBeLessThan(viewport.height - 40);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `.playwright/editor/5-celular-${viewport.width}.png` });
    });
  });
}
