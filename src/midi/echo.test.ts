import { describe, expect, it } from 'vitest';
import { createEchoFilter } from './echo';

describe('createEchoFilter', () => {
  it('reconoce el eco de una nota enviada hace poco, una sola vez', () => {
    const filter = createEchoFilter(40);
    filter.remember(60, true, 1000);
    expect(filter.isEcho(60, true, 1010)).toBe(true);
    expect(filter.isEcho(60, true, 1012)).toBe(false);
  });

  it('no confunde una nota tocada después de la ventana', () => {
    const filter = createEchoFilter(40);
    filter.remember(60, true, 1000);
    expect(filter.isEcho(60, true, 1100)).toBe(false);
  });

  it('distingue nota, encendido y apagado', () => {
    const filter = createEchoFilter(40);
    filter.remember(60, true, 1000);
    expect(filter.isEcho(62, true, 1005)).toBe(false);
    expect(filter.isEcho(60, false, 1005)).toBe(false);
  });
});
