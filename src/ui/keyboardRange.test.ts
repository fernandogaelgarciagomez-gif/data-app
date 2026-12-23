import { describe, expect, it } from 'vitest';
import { isBlackKey } from '../music/notes';
import { contains, defaultStart, rangeAround, rangeFrom, wholeKeyboard } from './keyboardRange';

const PHONE = 390;

describe('teclado en celular', () => {
  it('en computadora se ve completo', () => expect(wholeKeyboard(61, null)).toEqual({ low: 36, high: 96 }));
  it('en un celular las 61 teclas no caben', () => expect(wholeKeyboard(61, PHONE)).toBeNull());
  it('sin pedir nada empieza en Do4 con teclas anchas', () => expect(rangeFrom(61, PHONE, defaultStart(PHONE))).toEqual({ low: 60, high: 76 }));
  it('al final del teclado se recorre para llenar el ancho', () => {
    const range = rangeFrom(61, PHONE, 96);
    expect(range).toEqual({ low: 81, high: 96 });
  });
  it('muestra todas las notas de la canción, aunque no quepan con teclas anchas', () => {
    expect(contains(rangeAround(61, PHONE, [48, 79]), [48, 79])).toBe(true);
  });
  it('las orillas siempre son teclas blancas', () => {
    for (const midis of [[61, 63], [66], [37], [94]]) {
      const { low, high } = rangeAround(61, PHONE, midis);
      expect(isBlackKey(low) || isBlackKey(high)).toBe(false);
      expect(contains({ low, high }, midis)).toBe(true);
    }
  });
  it('ignora las notas fuera del teclado', () => expect(rangeAround(61, PHONE, [20, 64])).toEqual(rangeAround(61, PHONE, [64])));
});
