// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { narrate, plainText, rankVoices, stopNarration, useNarrationStore } from './narration';

type Voice = { name: string; lang: string; localService: boolean };
const voice = (name: string, lang: string, localService = true): Voice => ({ name, lang, localService });
const RAUL = voice('Microsoft Raul - Spanish (Mexico)', 'es-MX');
const SABINA = voice('Microsoft Sabina - Spanish (Mexico)', 'es-MX');
const ONLINE = voice('Microsoft Dalia Online (Natural) - Spanish (Mexico)', 'es-MX', false);

describe('elegir la voz de Bit', () => {
  it('una voz instalada va antes que una de internet, aunque la de internet salga primero en la lista', () => {
    const helena = voice('Microsoft Helena - Spanish (Spain)', 'es-ES');
    expect(rankVoices([ONLINE, helena, SABINA, RAUL]).map((item) => item.name)).toEqual([RAUL, SABINA, helena, ONLINE].map((item) => item.name));
  });

  it('Brave agrega voces inventadas con el mismo idioma: las de nombre conocido van antes', () => {
    expect(rankVoices([voice('Irving', 'es-MX'), SABINA])[0]).toBe(SABINA);
  });

  it('sin internet no ofrece voces de la red, y nunca una en otro idioma', () => {
    expect(rankVoices([ONLINE, voice('Microsoft Zira', 'en-US')], false)).toEqual([]);
  });
});

describe('narrar', () => {
  class Utterance {
    voice: Voice | null = null;
    onstart?: () => void;
    onend?: () => void;
    onerror?: () => void;
    constructor(public text: string) {}
  }
  let voices: Voice[];
  let spoken: Utterance[];
  let voicesChanged: (() => void)[];

  beforeEach(() => {
    vi.useFakeTimers();
    voices = [SABINA, RAUL];
    spoken = [];
    voicesChanged = [];
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => voices,
      speak: (utterance: Utterance) => spoken.push(utterance),
      cancel: () => {},
      addEventListener: (_: string, listener: () => void) => voicesChanged.push(listener),
      removeEventListener: () => {},
    });
  });
  afterEach(() => {
    stopNarration();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  const settle = () => vi.advanceTimersByTimeAsync(0);

  it('espera a que el navegador cargue las voces en vez de hablar sin elegir ninguna', async () => {
    voices = [];
    narrate('Hola');
    await settle();
    expect(spoken).toHaveLength(0);
    voices = [SABINA, RAUL];
    voicesChanged.forEach((listener) => listener());
    await settle();
    expect(spoken[0].voice).toBe(RAUL);
  });

  it('avisa una sola vez al terminar de hablar', async () => {
    const done = vi.fn();
    narrate('Toca el **Do**.', done);
    await settle();
    expect(spoken[0].text).toBe('Toca el Do.');
    spoken[0].onstart!();
    spoken[0].onend!();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(done.mock.calls).toEqual([[true]]);
  });

  it('si una voz no arranca o falla prueba la siguiente, y si ninguna habla lo dice', async () => {
    const done = vi.fn();
    narrate('Hola', done);
    await settle();
    await vi.advanceTimersByTimeAsync(2600);
    expect(spoken.map((item) => item.voice)).toEqual([RAUL, SABINA]);
    spoken[1].onerror!();
    expect(done.mock.calls).toEqual([[false]]);
    expect(useNarrationStore.getState().status).toBe('failed');
  });

  it('si la voz nunca avisa que terminó, no se queda esperando para siempre', async () => {
    const done = vi.fn();
    narrate('Hola', done);
    await settle();
    spoken[0].onstart!();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(done).toHaveBeenCalledWith(true);
  });

  it('al detenerla o cambiar de paso, la anterior ya no avisa', async () => {
    const first = vi.fn();
    const second = vi.fn();
    narrate('Uno', first);
    await settle();
    narrate('Dos', second);
    await settle();
    spoken[0].onend!();
    stopNarration();
    spoken[1].onend!();
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });

  it('quita el formato del texto', () => {
    expect(plainText('# Hola\n**Do** y *Re*')).toBe('Hola Do y Re');
  });
});
