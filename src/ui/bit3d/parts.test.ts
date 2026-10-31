import { describe, expect, it } from 'vitest';
import { BLACK_AFTER_WHITE, bitParts, floatingKey } from './parts';

describe('bitParts', () => {
  it('sin unidades no tiene mejoras y con 10 las tiene todas', () => {
    expect(Object.values(bitParts(0)).some(Boolean)).toBe(false);
    expect(Object.values(bitParts(10)).every(Boolean)).toBe(true);
  });

  it('cada unidad agrega su mejora en orden', () => {
    expect(bitParts(1).antennaLight).toBe(true);
    expect(bitParts(1).expressions).toBe(false);
    expect(bitParts(6).jacket).toBe(true);
    expect(bitParts(8).keyboard).toBe(false);
    expect(bitParts(9).keyboard).toBe(true);
    expect(bitParts(9).complete).toBe(false);
  });
});

describe('floatingKey', () => {
  it('pone las blancas en orden y en cualquier octava', () => {
    expect(floatingKey(60)).toEqual({ white: true, index: 0 });
    expect(floatingKey(71)).toEqual({ white: true, index: 6 });
    expect(floatingKey(48 + 5)).toEqual({ white: true, index: 3 });
  });

  it('pone cada negra entre las dos blancas que le tocan', () => {
    expect(floatingKey(61)).toEqual({ white: false, index: 0 });
    expect(floatingKey(70)).toEqual({ white: false, index: 4 });
    // Fa# va después de Fa (la cuarta blanca)
    expect(BLACK_AFTER_WHITE[floatingKey(66).index]).toBe(3);
  });
});
