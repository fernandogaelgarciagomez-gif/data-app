import type { Page } from '@playwright/test';
import { expect, notesOf, playAt, tap, test, waitForStart, flatBit } from './support';

const FOLDER = 'public/contenido/partituras';
const HIGHEST = 96;
const LOWEST = 36;

test('modo exposición: una visita elige, toca solo con el piano y pasa a la siguiente persona, sin tocar el progreso', async ({ page }) => {
  await flatBit(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Modo exposición' }).click();
  await page.getByRole('button', { name: /Elige tu nivel/ }).click();
  await expect(page.getByRole('heading', { name: 'Principiante' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('button', { name: /^[123]/ })).toHaveCount(9);

  await page.getByRole('button', { name: /Cinco notas/ }).click();
  await expect(page.getByText(/la siguiente te espera/)).toBeVisible();
  await page.waitForTimeout(800);
  await tap(page, 50); // cualquier tecla empieza, y esa no cuenta como error
  await expect(page.getByText('Toca: Do4')).toBeVisible();
  await expect(page.locator('[data-cascada]')).toBeVisible();

  const notes = notesOf(`${FOLDER}/u02-l02-escalera.musicxml`);
  const play = async () => {
    // Al repetir, la partitura se vuelve a cargar y hasta entonces no recibe notas
    await expect(page.getByText('Toca: Do4')).toBeVisible();
    for (const [index, note] of notes.entries()) {
      await expect(page.locator('dt', { hasText: 'Correctas' }).locator('+ dd')).toHaveText(String(index));
      await tap(page, note.midi);
    }
    await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toBeVisible();
    await expect(page.getByText('100%')).toBeVisible();
  };
  await play();

  // La tecla más grave repite; la más aguda deja todo listo para la siguiente persona
  await tap(page, LOWEST);
  await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toHaveCount(0);
  await play();
  await tap(page, HIGHEST);
  await expect(page.getByRole('button', { name: /Registro del puesto: 1 persona, 2 actividades terminadas/ })).toBeVisible();

  await page.getByRole('link', { name: 'Salir' }).click();
  await expect(page.getByText(/0 lecciones completadas · 0 logros/)).toBeVisible();
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Registro del puesto/ }).click();
  await expect(page.getByText('Principiante: 2 · 100 % de precisión promedio')).toBeVisible();
  await page.getByRole('button', { name: 'Borrar registro' }).click();
  await page.getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(page.getByRole('button', { name: /Registro del puesto: 0 personas/ })).toBeVisible();
});

test('modo exposición: en Difícil el conteo empieza solo y se califica con metrónomo', async ({ page }) => {
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Elige tu nivel/ }).click();
  await page.getByRole('button', { name: /El son de Bit/ }).click();
  await expect(page.getByText(/a 56 por minuto/)).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  const start = await waitForStart(page, 60000 / 56);
  await playAt(page, [{ midi: 60, at: start }]);
  await expect(page.getByRole('region', { name: '¡Buen intento!' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Probar otra' }).click();
  await expect(page.getByRole('heading', { name: 'Difícil' })).toBeVisible();
});

test('modo exposición: si nadie toca, vuelve solo al inicio', async ({ page }) => {
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Elige tu nivel/ }).click();
  await page.getByRole('button', { name: /Minueto en Sol/ }).click();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await expect(page.getByText('Toca: Re5')).toBeVisible();
  await expect(page.getByText(/¿Sigues ahí\?/)).toBeVisible({ timeout: 50_000 });
  await expect(page.getByRole('heading', { name: /Soy Bit/ })).toBeVisible({ timeout: 20_000 });
});

const correct = (page: Page) => page.locator('dt', { hasText: 'Correctas' }).locator('+ dd');
const played = (page: Page) => page.evaluate(() => window.fakeMidi.sent.filter(({ bytes }) => bytes[0] === 0x90 && bytes[2] > 0).map(({ bytes }) => bytes[1]));

test('modo exposición: en una pieza conocida se toca la melodía y Bit agrega el acompañamiento', async ({ page }) => {
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Toca algo que conoces/ }).click();
  await page.getByRole('button', { name: /Quinta Sinfonía/ }).click();
  await expect(page.getByText(/yo te acompaño/)).toBeVisible();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  await expect(page.getByText('Toca: Sol4')).toBeVisible();
  const melody = [67, 67, 67, 63, 65, 65, 65, 62, 67, 67, 67, 63, 68, 68, 68, 67, 75, 75, 75, 72, 67, 67, 67, 62, 68, 68, 68, 67, 77, 77, 77, 74, 79, 79, 77, 75];
  await tap(page, melody[0]);
  // Con el primer Sol, Bit toca dos más graves
  await expect.poll(() => played(page)).toEqual(expect.arrayContaining([43, 55]));
  for (const [index, midi] of melody.entries()) {
    if (index === 0) continue;
    await expect(correct(page)).toHaveText(String(index));
    await tap(page, midi);
  }
  await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toBeVisible();
  await expect(page.getByText('100%')).toBeVisible();
});

test('modo exposición: una minilección se termina solo con el piano y dice qué aprendiste', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { narration: false }, version: 0 })));
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Toca tu primer acorde/ }).click();
  await expect(page.getByText(/varias notas que suenan juntas/)).toBeVisible();
  await tap(page, HIGHEST);
  await expect(page.getByText('Primero una por una: Do, Mi y Sol.')).toBeVisible();
  for (const midi of [60, 64, 67]) await tap(page, midi);
  await expect(page.getByText('Ahora las tres juntas.')).toBeVisible();
  const chord = (notes: number[]) => page.evaluate((keys) => {
    for (const key of keys) window.fakeMidi.send([0x90, key, 80]);
    for (const key of keys) window.fakeMidi.send([0x80, key, 0]);
  }, notes);
  await chord([60, 64, 67]);
  await expect(page.getByText(/Recorre la mano hasta Sol/)).toBeVisible();
  await chord([67, 71, 74]);
  await expect(page.getByRole('region', { name: '¡Bien hecho!' })).toContainText('Aprendiste a tocar los acordes de Do y de Sol.');
  await tap(page, HIGHEST);
  await expect(page.getByRole('button', { name: /Registro del puesto: 1 persona, 1 actividad terminada/ })).toBeVisible();
});

test('modo exposición: la minilección de memoria esconde las notas, ayuda a los dos errores y se termina con el piano', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { narration: false }, version: 0 })));
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Toca de memoria/ }).click();
  await expect(page.getByText(/Vas a aprender cuatro notas/)).toBeVisible();
  await tap(page, HIGHEST);
  await expect(page.getByText(/Toca Do, Re, Mi y otra vez Do/)).toBeVisible();
  for (const midi of [60, 62, 64, 60]) await tap(page, midi);
  await expect(page.getByText(/Ya se escondieron/)).toBeVisible();
  await expect(page.getByText(/Do, Re, Mi, Do/)).toHaveCount(0);
  for (const midi of [65, 67]) await tap(page, midi);
  await expect(page.getByText(/Pista: .*Do, Re, Mi, Do/)).toBeVisible();
  for (const midi of [60, 62, 64, 60]) await tap(page, midi);
  await expect(page.getByText(/Así empieza Martinillo/)).toBeVisible();
  for (const midi of [60, 62, 64, 60, 60, 62, 64, 60]) await tap(page, midi);
  await expect(page.getByRole('region', { name: '¡Bien hecho!' })).toContainText('Aprendiste de memoria el inicio de Martinillo.');
});

test('modo exposición: al terminar una minilección Bit dice qué se aprendió, sin que nada lo calle', async ({ page }) => {
  // Voz de prueba: apunta lo que se terminó de decir, no lo que se quedó a medias
  await page.addInitScript(() => {
    const said: string[] = [];
    let timer = 0;
    const voice = { name: 'Microsoft Raul', lang: 'es-MX', localService: true };
    class Utterance { voice = voice; lang = ''; rate = 1; onstart?: () => void; onend?: () => void; constructor(public text: string) {} }
    const synth = Object.assign(new EventTarget(), {
      getVoices: () => [voice],
      cancel: () => window.clearTimeout(timer),
      speak: (phrase: Utterance) => {
        phrase.onstart?.();
        timer = window.setTimeout(() => { said.push(phrase.text); phrase.onend?.(); }, 100);
      },
    });
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
    Object.assign(window, { SpeechSynthesisUtterance: Utterance, said });
  });
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Toca de memoria/ }).click();
  for (const [text, keys] of [[/Toca Do, Re, Mi y otra vez Do/, 1], [/Ya se escondieron/, 1], [/Así empieza Martinillo/, 2]] as const) {
    await expect(page.getByText(text)).toBeVisible();
    for (let i = 0; i < keys; i++) for (const midi of [60, 62, 64, 60]) await tap(page, midi);
  }
  await expect(page.getByRole('region', { name: '¡Bien hecho!' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { said: string[] }).said.at(-1))).toBe('¡Bien hecho! Aprendiste de memoria el inicio de Martinillo.');
});

test('modo exposición: una canción de Mis canciones sale en el puesto solo con los compases elegidos', async ({ page }) => {
  await page.goto('/partituras?vista=mias');
  await page.getByLabel('Elegir archivo de partitura').setInputFiles(`${FOLDER}/martinillo.musicxml`);
  await expect(page).toHaveURL(/\/partituras\/mias\/\d+$/);
  await page.goto('/exposicion');
  await page.getByRole('button', { name: /Elegir de Mis canciones/ }).click();
  await page.getByRole('checkbox', { name: 'Martinillo' }).check();
  await page.getByLabel('hasta el').selectOption('1');
  await expect(page.getByText('4 notas · unos 3 s')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /Toca algo que conoces/ }).click();
  await page.getByRole('button', { name: /Martinillo/ }).click();
  await page.getByRole('button', { name: 'Empezar ▶' }).click();
  for (const [index, midi] of [60, 62, 64, 60].entries()) {
    await expect(correct(page)).toHaveText(String(index));
    await tap(page, midi);
  }
  await expect(page.getByRole('region', { name: '¡Lo lograste!' })).toBeVisible();
});

for (const [how, play] of [
  // Clic en la tecla del centro de las 36 blancas de un teclado de 61: un Do
  ['la pantalla', async (page: Page) => {
    const box = (await page.getByRole('group', { name: 'Teclado virtual' }).boundingBox())!;
    await page.mouse.click(box.x + (box.width * 14.5) / 36, box.y + box.height - 12);
  }],
  ['una tecla de la computadora que se deja presionada', async (page: Page) => {
    for (let i = 0; i < 8; i++) {
      await page.keyboard.down('a');
      await page.waitForTimeout(60);
    }
    await page.keyboard.up('a');
  }],
  ['el piano, sin dejar de tocar', async (page: Page) => {
    await page.evaluate(() => {
      window.setInterval(() => {
        window.fakeMidi.send([0x90, 60, 80]);
        window.fakeMidi.send([0x80, 60, 0]);
      }, 400);
    });
  }],
] as const) {
  test(`modo exposición: la minilección avanza sola al tocar con ${how}`, async ({ page }) => {
    await flatBit(page); // «¡Eso es!» dura dos segundos
    await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { narration: false }, version: 0 })));
    await page.goto('/exposicion');
    await page.getByRole('button', { name: /Encuentra el Do/ }).click();
    await page.getByRole('button', { name: 'Siguiente ▶' }).click();
    await expect(page.getByText('Toca un Do, el que quieras.')).toBeVisible();
    // Se mira mientras se toca: después, el aviso ya pudo haberse ido
    await Promise.all([expect(page.getByText('¡Eso es!')).toBeVisible(), play(page)]);
    await expect(page.getByText(/Ahora encuentra todos los Do/)).toBeVisible();
  });
}
