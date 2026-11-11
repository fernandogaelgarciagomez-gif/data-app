// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KEYBOARD_RANGES } from '../music/notes';
import { VirtualKeyboard } from './VirtualKeyboard';

afterEach(cleanup);

function renderKeyboard(props: Partial<Parameters<typeof VirtualKeyboard>[0]> = {}) {
  const onPress = vi.fn();
  const onRelease = vi.fn();
  const view = render(
    <VirtualKeyboard
      low={KEYBOARD_RANGES[61].low}
      high={KEYBOARD_RANGES[61].high}
      active={{}}
      naming="do-re-mi"
      showLabels
      onPress={onPress}
      onRelease={onRelease}
      {...props}
    />,
  );
  return { ...view, onPress, onRelease };
}

describe('VirtualKeyboard', () => {
  it('dibuja 61 teclas, 36 blancas y 25 negras', () => {
    const { container } = renderKeyboard();
    const keys = container.querySelectorAll('[data-midi]');
    expect(keys).toHaveLength(61);
    expect([...keys].filter((key) => key.className.includes('z-10'))).toHaveLength(25);
  });

  it('dibuja 88 teclas con el rango largo', () => {
    const { container } = renderKeyboard({ low: KEYBOARD_RANGES[88].low, high: KEYBOARD_RANGES[88].high });
    expect(container.querySelectorAll('[data-midi]')).toHaveLength(88);
  });

  it('marca las teclas presionadas', () => {
    const { container } = renderKeyboard({ active: { 60: { velocity: 90, source: 'midi', t: 0 } } });
    expect(container.querySelector('[data-midi="60"]')?.hasAttribute('data-pressed')).toBe(true);
    expect(container.querySelector('[data-midi="62"]')?.hasAttribute('data-pressed')).toBe(false);
  });

  it('manda la nota al presionar con el ratón y la suelta al levantar el botón', () => {
    const { container, onPress, onRelease } = renderKeyboard();
    const key = container.querySelector('[data-midi="64"]')!;
    fireEvent.pointerDown(key, { pointerId: 1, buttons: 1 });
    expect(onPress).toHaveBeenCalledWith(64, expect.any(Number), expect.any(Number));
    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(onRelease).toHaveBeenCalledWith(64, expect.any(Number));
  });
});
