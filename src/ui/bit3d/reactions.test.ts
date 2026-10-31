import { describe, expect, it } from 'vitest';
import { bitReact, onBitReaction, onBitTalking, setBitTalking, type BitReaction } from './reactions';

describe('reacciones de Bit', () => {
  it('avisa a todos los Bit en pantalla y deja de avisar al desuscribirse', () => {
    const seen: BitReaction[] = [];
    const off = onBitReaction((reaction) => seen.push(reaction));
    bitReact('good');
    bitReact('miss');
    off();
    bitReact('celebrate');
    expect(seen).toEqual(['good', 'miss']);
  });

  it('un Bit que aparece mientras la voz habla se entera enseguida', () => {
    setBitTalking(true);
    const seen: boolean[] = [];
    const off = onBitTalking((talking) => seen.push(talking));
    setBitTalking(true); // repetido: no avisa otra vez
    setBitTalking(false);
    off();
    expect(seen).toEqual([true, false]);
  });
});
