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
      /** Lo que la app le mandó al teclado, con la hora para la que lo agendó. */
      sent: { bytes: number[]; at?: number }[];
    };
  }
}

/** Web MIDI simulado: un puerto con el nombre del PSR-E383, que entrega los mensajes como lo hace el navegador. */
function installFakeMidi({ connected, name }: { connected: boolean; name: string }) {
  const sent: { bytes: number[]; at?: number }[] = [];
  const input = { id: 'entrada-1', name, state: 'connected', onmidimessage: null as ((event: unknown) => void) | null };
  const output = { id: 'salida-1', name, state: 'connected', send: (bytes: number[], at?: number) => void sent.push({ bytes: [...bytes], at }) };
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
      access.inputs.set(input.id, input);
      access.outputs.set(output.id, output);
      access.onstatechange?.();
    },
  };
}

/** Lo que necesita cualquier página de prueba: sin descargar el piano y con la lista de errores no atrapados. */
export async function preparePage(page: Page, midi: 'connected' | 'unplugged' | 'unsupported' = 'connected'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://tonejs.github.io/**', (route) => route.abort());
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

/** Toca varias teclas seguidas y comprueba que Data ya contó cada una. */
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
