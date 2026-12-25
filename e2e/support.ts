import { readFileSync } from 'node:fs';
import { test as base, expect, type Page } from '@playwright/test';

export { expect };

export const KEYBOARD_NAME = 'Digital Keyboard';

// Las teclas negras de un teclado de 61 teclas (Do2 a Do7), como las pide la lección 1.1
const BLACK_KEYS = Array.from({ length: 61 }, (_, i) => 36 + i);
export const TWO_GROUPS = BLACK_KEYS.filter((midi) => [1, 3].includes(midi % 12));
export const THREE_GROUPS = BLACK_KEYS.filter((midi) => [6, 8, 10].includes(midi % 12));

declare global {
  interface Window {
    fakeMidi: {
      /** Entrega un mensaje; `timeStamp` es la hora del teclado, que Web MIDI manda aparte de cuándo llega. */
      send: (bytes: number[], timeStamp?: number) => void;
      plugIn: () => void;
      /** Como jalar el cable: el puerto sigue en la lista, pero desconectado. */
      unplug: () => void;
      /** Lo que la app le mandó al teclado, con la hora para la que lo agendó. */
      sent: { bytes: number[]; at?: number }[];
    };
  }
}

/** Web MIDI simulado: un puerto con el nombre del PSR-E383, que entrega los mensajes como lo hace el navegador. */
function installFakeMidi({ connected, name }: { connected: boolean; name: string }) {
  const sent: { bytes: number[]; at?: number }[] = [];
  const input = { id: 'entrada-1', name, state: 'connected' as MIDIPortDeviceState, onmidimessage: null as ((event: unknown) => void) | null };
  const output = { id: 'salida-1', name, state: 'connected' as MIDIPortDeviceState, send: (bytes: number[], at?: number) => void sent.push({ bytes: [...bytes], at }) };
  const access = {
    inputs: new Map(connected ? [[input.id, input]] : []),
    outputs: new Map(connected ? [[output.id, output]] : []),
    onstatechange: null as (() => void) | null,
  };
  Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => access });
  const query = navigator.permissions.query.bind(navigator.permissions);
  navigator.permissions.query = (descriptor) =>
    (descriptor.name as string) === 'midi' ? Promise.resolve({ state: 'granted' } as PermissionStatus) : query(descriptor);
  window.fakeMidi = {
    sent,
    send: (bytes, timeStamp = performance.now()) => input.onmidimessage?.({ data: new Uint8Array(bytes), timeStamp }),
    plugIn: () => {
      input.state = output.state = 'connected';
      access.inputs.set(input.id, input);
      access.outputs.set(output.id, output);
      access.onstatechange?.();
    },
    unplug: () => {
      input.state = output.state = 'disconnected';
      access.onstatechange?.();
    },
  };
}

/** Lo que necesita cualquier página de prueba: sin descargar el piano y con la lista de errores no atrapados. */
export async function preparePage(page: Page, midi: 'connected' | 'unplugged' | 'unsupported' = 'connected'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://tonejs.github.io/**', (route) => route.abort());
  // Las pruebas avanzan a mano, paso por paso; el avance automático tiene las suyas (hands-free.spec.ts)
  await page.addInitScript(() => {
    if (localStorage.getItem('data.ajustes') === null) localStorage.setItem('data.ajustes', JSON.stringify({ state: { autoAdvance: false }, version: 0 }));
  });
  if (midi === 'unsupported') await page.addInitScript(() => delete (Navigator.prototype as Partial<Navigator>).requestMIDIAccess);
  else await page.addInitScript(installFakeMidi, { connected: midi === 'connected', name: KEYBOARD_NAME });
  return errors;
}

type MidiMode = 'connected' | 'unplugged' | 'unsupported';

export const test = base.extend<{ midi: MidiMode }>({
  midi: ['connected', { option: true }],
  page: async ({ page, midi }, use) => {
    const errors = await preparePage(page, midi);
    await use(page);
    expect(errors, 'errores no atrapados en la página').toEqual([]);
  },
});

/**
 * Con el Bit plano, para las pruebas que miran avisos de pocos segundos o abren varias pantallas con Bit: el navegador de las
 * pruebas no tiene tarjeta gráfica y preparar el 3D congela la página de 3 a 8 segundos. Con la de una laptop no pasa.
 */
export async function flatBit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith('webgl') ? null : Reflect.apply(getContext, this, [kind, ...rest]);
    } as typeof getContext;
  });
}

/** Toca y suelta una tecla. El PSR-E383 apaga las notas con 0x90 y velocidad 0. */
export async function tap(page: Page, midi: number, { velocity = 80, channel = 1 } = {}): Promise<void> {
  await page.evaluate(
    ([note, force, status]) => {
      window.fakeMidi.send([status, note, force]);
      window.fakeMidi.send([status, note, 0]);
    },
    [midi, velocity, 0x90 | (channel - 1)],
  );
}

/** Toca varias teclas seguidas y comprueba que Data Piano ya contó cada una. */
export async function tapAll(page: Page, notes: number[]): Promise<void> {
  for (const midi of notes) await tap(page, midi);
}

const PITCH_CLASSES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export type ScoreNote = { midi: number; startBeats: number };

/** Las notas de una partitura de una sola voz, en orden, sacadas del mismo archivo que usa la app. */
export function notesOf(file: string): ScoreNote[] {
  const xml = readFileSync(file, 'utf-8');
  const divisions = Number(/<divisions>(\d+)<\/divisions>/.exec(xml)?.[1] ?? 1);
  let beat = 0;
  return [...xml.matchAll(/<note>.*?<\/note>/gs)].map(([note]) => {
    const [, step, alter, octave] = /<step>([A-G])<\/step>\s*(?:<alter>(-?\d)<\/alter>\s*)?<octave>(\d)<\/octave>/.exec(note)!;
    const parsed = { midi: (Number(octave) + 1) * 12 + PITCH_CLASSES[step] + Number(alter ?? 0), startBeats: beat };
    beat += Number(/<duration>(\d+)<\/duration>/.exec(note)![1]) / divisions;
    return parsed;
  });
}

// La Oda a la alegría, la partitura de las pruebas del modo tiempo
export const BEAT_MS = 60000 / 72;
const COUNT_IN_BEATS = 4;
const DRUM_NOTE_ON = 0x99;

/** Espera el conteo y devuelve cuándo cae el tiempo 0, a partir de los clics que el metrónomo le manda al teclado. */
export async function waitForStart(page: Page, beatMs = BEAT_MS, countInBeats = COUNT_IN_BEATS): Promise<number> {
  await expect(page.getByText(/Prepárate/)).toBeVisible();
  // Con varias pasadas seguidas, el conteo de esta empieza después de una pausa larga entre clics
  const handle = await page.waitForFunction(
    ([status, beat]) => {
      const clicks = window.fakeMidi.sent.filter(({ bytes }) => bytes[0] === status).map(({ at }) => at!);
      const first = clicks.findLastIndex((at, index) => index === 0 || at - clicks[index - 1] > beat * 1.5);
      return first >= 0 && clicks.length - first >= 2 && clicks[clicks.length - 1] > performance.now() - beat * 2 ? clicks.slice(first) : null;
    },
    [DRUM_NOTE_ON, beatMs],
  );
  const [first, second] = (await handle.jsonValue())!;
  expect(second - first).toBeCloseTo(beatMs, 0);
  return first + countInBeats * beatMs;
}

/**
 * Cuántas negras se separa la nota `blockIndex` de donde debería ir según el reloj. Las notas 0 y 2 deben estar a dos
 * negras de distancia, y da la medida de la pantalla. `offsetBeats`: dónde empieza el tramo que se está tocando.
 */
export function cascadeDrift(page: Page, { startAt, beatMs, noteBeat, blockIndex, offsetBeats = 0 }: { startAt: number; beatMs: number; noteBeat: number; blockIndex: number; offsetBeats?: number }): Promise<number> {
  return page.evaluate(
    async ({ startAt: start, beatMs: ms, noteBeat: beat, blockIndex: index, offsetBeats: offset }) => {
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, start + ms - performance.now())));
      return new Promise<number>((resolve) => {
        requestAnimationFrame(() =>
          requestAnimationFrame((now) => {
            const host = document.querySelector('[data-cascada]')!.getBoundingClientRect();
            const list = document.querySelectorAll('[data-cascada] [data-midi]');
            const pixelsPerBeat = (list[0].getBoundingClientRect().top - list[2].getBoundingClientRect().top) / 2;
            const shownBeatsAway = (host.bottom - list[index].getBoundingClientRect().bottom) / pixelsPerBeat;
            resolve(Math.abs(shownBeatsAway - (beat - (offset + (now - start) / ms))));
          }),
        );
      });
    },
    { startAt, beatMs, noteBeat, blockIndex, offsetBeats },
  );
}

/** Toca toda la partitura en modo espera siguiendo solo lo que marca la cascada. `stuck` dice dónde se atoró. */
export function walkWithCascade(page: Page): Promise<{ steps: number; stuck: string | null }> {
  return page.evaluate(async () => {
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const hasResults = () => [...document.querySelectorAll('h2')].some((title) => /Lo lograste|Casi/.test(title.textContent ?? ''));
    const hint = () => document.querySelector('p[aria-live="polite"]')?.textContent ?? '';
    const currentMidis = () => [...new Set([...document.querySelectorAll<HTMLElement>('[data-cascada] [data-own="true"][data-state="current"]')].map((block) => Number(block.dataset.midi)))];
    const correct = () => [...document.querySelectorAll('dt')].find((term) => term.textContent === 'Correctas')?.nextElementSibling?.textContent ?? '';

    let steps = 0;
    while (!hasResults() && steps < 1000) {
      let midis = currentMidis();
      for (let wait = 0; wait < 100 && midis.length === 0 && !hasResults(); wait++) {
        await sleep(30);
        midis = currentMidis();
      }
      if (hasResults()) break;
      if (midis.length === 0) return { steps, stuck: `sin nota marcada; el aviso dice "${hint()}"` };

      const before = correct();
      for (const midi of midis) window.fakeMidi.send([0x90, midi, 80]);
      for (const midi of midis) window.fakeMidi.send([0x90, midi, 0]);
      for (let wait = 0; wait < 200 && correct() === before && !hasResults(); wait++) await sleep(15);
      if (correct() === before && !hasResults()) return { steps, stuck: `tocó ${midis.join('+')} y no avanzó; el aviso dice "${hint()}"` };
      steps++;
    }
    return { steps, stuck: null };
  });
}

export type Hit = { midi: number; at: number };

/** Toca a la hora exacta: el mensaje lleva la hora del teclado, así que no importa lo lenta que vaya la pantalla. */
export async function playAt(page: Page, hits: Hit[]): Promise<void> {
  await page.evaluate((list) => {
    for (const { midi, at } of list) {
      window.setTimeout(
        () => {
          window.fakeMidi.send([0x90, midi, 80], at);
          window.fakeMidi.send([0x90, midi, 0], at + 100);
        },
        Math.max(0, at - performance.now()),
      );
    }
  }, hits);
}

export const onBeat = (note: ScoreNote, start: number, offsetMs = 0): Hit => ({ midi: note.midi, at: start + note.startBeats * BEAT_MS + offsetMs });

const next = (page: Page) => page.getByRole('button', { name: 'Siguiente ▶' });
const done = (page: Page) => page.getByText('✓ ¡Eso es!');

async function nextStep(page: Page, step: number): Promise<void> {
  await next(page).click();
  await expect(page.getByText(`Paso ${step} de 10`)).toBeVisible();
}

/** Recorre la lección 1.1 completa con el teclado simulado, desde Lecciones hasta la pantalla final. */
export async function completeFirstLesson(page: Page): Promise<void> {
  await page.goto('/lecciones');
  await page.getByRole('link', { name: /Empezar: 1\.1/ }).click();
  await expect(page.getByRole('heading', { name: /Lección 1\.1/ })).toBeVisible();

  await nextStep(page, 2);
  await tap(page, 60);
  await expect(done(page)).toBeVisible();

  await nextStep(page, 3);
  await nextStep(page, 4);
  await tap(page, 60);
  await expect(page.getByText('Esa fue Do4. Esa no es. Intenta otra vez.')).toBeVisible();
  await expect(next(page)).toBeDisabled();
  await tap(page, 61);
  await expect(done(page)).toBeVisible();

  await nextStep(page, 5);
  await nextStep(page, 6);
  await tapAll(page, [61, 63]);
  await expect(done(page)).toBeVisible();

  await nextStep(page, 7);
  await tapAll(page, [66, 68, 70]);
  await expect(done(page)).toBeVisible();

  await nextStep(page, 8);
  await tapAll(page, TWO_GROUPS);
  await expect(done(page)).toBeVisible();

  await nextStep(page, 9);
  await tapAll(page, THREE_GROUPS);
  await expect(done(page)).toBeVisible();

  await nextStep(page, 10);
  await page.getByRole('button', { name: 'Terminar lección ✓' }).click();
  await expect(page.getByRole('heading', { name: '¡Terminaste Conoce tu teclado!' })).toBeVisible();
}

/** Abre Opciones en el panel de la práctica (manos, tramo, velocidad, repetir, metrónomo), que empieza plegado. */
export async function openOptions(page: Page): Promise<void> {
  const details = page.locator('details:has(summary:has-text("Opciones"))');
  if (!(await details.evaluate((element) => (element as HTMLDetailsElement).open))) await details.locator('summary').click();
}

type LessonFile = { pasos: { tipo: string; partitura?: string }[] };

/** Un alumno que va en el paso `step` de una lección, por medio de un respaldo con las demás ya completadas. */
export async function openAtStep(page: Page, lesson: string, step: number): Promise<void> {
  const read = <T>(path: string) => JSON.parse(readFileSync(`public/contenido/${path}`, 'utf-8')) as T;
  const { pasos } = read<LessonFile>(`lecciones/${lesson}.json`);
  const others = read<{ lecciones: string[] }[]>('unidades.json').flatMap((unit) => unit.lecciones).filter((id) => id !== lesson);
  const backup = {
    app: 'data',
    version: 1,
    perfil: { nombre: 'Alumno', avatar: 'oso' },
    progreso: others.map((leccionId) => ({ leccionId, completada: true, mejorPrecision: 1, estrellas: 3, intentos: 1, fechaPrimera: Date.now(), fechaUltima: Date.now() })),
    intentos: [],
    logros: [],
    sesiones: [],
    lecciones: [
      {
        leccionId: lesson,
        avance: {
          firma: pasos.map((item) => (item.partitura ? `${item.tipo}:${item.partitura}` : item.tipo)).join('|'),
          resultados: Object.fromEntries(Array.from({ length: step - 1 }, (_, i) => [i, {}])),
        },
      },
    ],
  };
  await page.goto('/progreso');
  await page.getByRole('tab', { name: 'Respaldo' }).click();
  await expect(page.getByRole('button', { name: 'Importar progreso' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'respaldo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText('Progreso importado.')).toBeVisible();
  await page.goto(`/lecciones/${lesson}`);
  await expect(page.getByText(`Paso ${step} de ${pasos.length}`)).toBeVisible();
}
