import { describe, expect, it } from 'vitest';
import { soundTargets } from './routing';

describe('soundTargets', () => {
  it('no repite en el teclado lo que ya tocaste en el teclado', () => {
    expect(soundTargets('midi', 'keyboard', true)).toEqual({ keyboard: false, laptop: false });
    expect(soundTargets('midi', 'both', true)).toEqual({ keyboard: false, laptop: true });
    expect(soundTargets('midi', 'laptop', true)).toEqual({ keyboard: false, laptop: true });
  });

  it('manda el ratón y el teclado de PC al teclado cuando está conectado', () => {
    expect(soundTargets('mouse', 'keyboard', true)).toEqual({ keyboard: true, laptop: false });
    expect(soundTargets('pc-keyboard', 'both', true)).toEqual({ keyboard: true, laptop: true });
    expect(soundTargets('mouse', 'laptop', true)).toEqual({ keyboard: false, laptop: true });
  });

  it('usa la laptop si elegiste el teclado pero no está conectado', () => {
    expect(soundTargets('mouse', 'keyboard', false)).toEqual({ keyboard: false, laptop: true });
    expect(soundTargets('pc-keyboard', 'both', false)).toEqual({ keyboard: false, laptop: true });
  });
});
