import { describe, expect, it } from 'vitest';
import { isSlow } from './effects';

const frames = (ms: number, count = 30) => Array.from({ length: count }, () => ms);

describe('isSlow', () => {
  it('60 cuadros por segundo no es lento', () => expect(isSlow(frames(16.7))).toBe(false));
  it('30 cuadros por segundo, como con el ahorro de batería, sí es lento', () => expect(isSlow(frames(33.3))).toBe(true));
  it('un solo cuadro largo no cuenta', () => expect(isSlow([...frames(16.7), 900])).toBe(false));
  it('con muy pocos cuadros no decide', () => expect(isSlow(frames(200, 3))).toBe(false));
});
