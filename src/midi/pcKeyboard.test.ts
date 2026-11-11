// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { midiBus } from './bus';
import { MAX_PC_OCTAVE, MIN_PC_OCTAVE, pcKeyToMidi, shiftOctave, startPcKeyboard } from './pcKeyboard';
import type { NoteEvent } from './types';
import { useKeysStore } from '../state/keysStore';

describe('pcKeyToMidi', () => {
  it('pone la fila A–K de Do a Do en la octava elegida', () => {
    expect(pcKeyToMidi('KeyA', 4)).toBe(60);
    expect(pcKeyToMidi('KeyJ', 4)).toBe(71);
    expect(pcKeyToMidi('KeyK', 4)).toBe(72);
    expect(pcKeyToMidi('KeyA', 3)).toBe(48);
  });

  it('pone las teclas negras en W E T Y U', () => {
    expect(['KeyW', 'KeyE', 'KeyT', 'KeyY', 'KeyU'].map((code) => pcKeyToMidi(code, 4))).toEqual([61, 63, 66, 68, 70]);
  });

  it('ignora otras teclas', () => {
    expect(pcKeyToMidi('KeyQ', 4)).toBeNull();
    expect(pcKeyToMidi('Space', 4)).toBeNull();
  });
});

describe('shiftOctave', () => {
  it('no se sale del rango permitido', () => {
    expect(shiftOctave(4, 1)).toBe(5);
    expect(shiftOctave(MIN_PC_OCTAVE, -1)).toBe(MIN_PC_OCTAVE);
    expect(shiftOctave(MAX_PC_OCTAVE, 1)).toBe(MAX_PC_OCTAVE);
  });
});

describe('startPcKeyboard', () => {
  let stop: () => void;
  let events: NoteEvent[];
  let unsubscribe: Array<() => void>;

  beforeEach(() => {
    useKeysStore.setState({ pcOctave: 4 });
    events = [];
    unsubscribe = [midiBus.on('noteOn', (e) => events.push(e)), midiBus.on('noteOff', (e) => events.push(e))];
    stop = startPcKeyboard();
  });

  afterEach(() => {
    stop();
    unsubscribe.forEach((fn) => fn());
  });

  const press = (type: 'keydown' | 'keyup', code: string, extra: KeyboardEventInit = {}) =>
    window.dispatchEvent(new KeyboardEvent(type, { code, ...extra }));

  it('manda nota encendida y apagada al bus', () => {
    press('keydown', 'KeyA');
    press('keyup', 'KeyA');
    expect(events.map((e) => [e.type, e.midi, e.source])).toEqual([
      ['on', 60, 'pc-keyboard'],
      ['off', 60, 'pc-keyboard'],
    ]);
  });

  it('ignora la repetición automática al dejar la tecla presionada', () => {
    press('keydown', 'KeyS');
    press('keydown', 'KeyS', { repeat: true });
    expect(events).toHaveLength(1);
  });

  it('suelta la nota correcta aunque cambie la octava con la tecla presionada', () => {
    press('keydown', 'KeyA');
    press('keydown', 'KeyX');
    press('keyup', 'KeyA');
    expect(useKeysStore.getState().pcOctave).toBe(5);
    expect(events.map((e) => [e.type, e.midi])).toEqual([
      ['on', 60],
      ['off', 60],
    ]);
  });
});
