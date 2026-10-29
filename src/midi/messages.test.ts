import { describe, expect, it } from 'vitest';
import { channelOf, parseMidiMessage } from './messages';

describe('parseMidiMessage', () => {
  it('traduce una nota encendida del canal 1', () => {
    expect(parseMidiMessage([0x90, 60, 100], 12.5)).toEqual({
      type: 'on', midi: 60, velocity: 100, t: 12.5, source: 'midi',
    });
  });

  it('trata 0x90 con velocidad 0 como nota apagada (así suelta las teclas el PSR-E383)', () => {
    expect(parseMidiMessage([0x90, 60, 0], 20)).toMatchObject({ type: 'off', midi: 60 });
  });

  it('acepta también 0x80 como nota apagada', () => {
    expect(parseMidiMessage([0x80, 64, 40], 30)).toMatchObject({ type: 'off', midi: 64 });
  });

  it('ignora el ritmo del acompañamiento en los canales 9 y 10', () => {
    expect(parseMidiMessage([0x98, 54, 90], 0)).toBeNull(); // canal 9
    expect(parseMidiMessage([0x99, 42, 90], 0)).toBeNull(); // canal 10
  });

  it('ignora active sensing y otros mensajes de sistema', () => {
    expect(parseMidiMessage([0xfe], 0)).toBeNull();
    expect(parseMidiMessage([0xf8], 0)).toBeNull();
  });

  it('reconoce el pedal de sustain (CC64) y lo demás de los controladores no', () => {
    expect(parseMidiMessage([0xb0, 64, 127], 5)).toEqual({ type: 'pedal', down: true, t: 5 });
    expect(parseMidiMessage([0xb0, 64, 0], 6)).toEqual({ type: 'pedal', down: false, t: 6 });
    expect(parseMidiMessage([0xb0, 7, 100], 7)).toBeNull();
  });

  it('permite calificar otro canal si se configura', () => {
    expect(parseMidiMessage([0x91, 60, 80], 0, 2)).toMatchObject({ type: 'on', midi: 60 });
    expect(parseMidiMessage([0x90, 60, 80], 0, 2)).toBeNull();
  });
});

describe('channelOf', () => {
  it('devuelve el canal 1–16 de los mensajes de canal', () => {
    expect(channelOf([0x90, 60, 1])).toBe(1);
    expect(channelOf([0x99, 42, 1])).toBe(10);
    expect(channelOf([0xbf, 64, 1])).toBe(16);
  });

  it('devuelve null para mensajes de sistema o datos vacíos', () => {
    expect(channelOf([0xfe])).toBeNull();
    expect(channelOf([])).toBeNull();
  });
});
