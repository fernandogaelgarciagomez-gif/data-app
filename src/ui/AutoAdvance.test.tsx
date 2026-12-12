// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emitNote } from '../midi/bus';
import { AdvanceNotice, useAutoAdvance } from './AutoAdvance';
import { usePianoControl } from './usePianoControl';

const advance = vi.fn();
const repeat = vi.fn();

function Example({ solved, active = true, always = false }: { solved: number; active?: boolean; always?: boolean }) {
  const countdown = useAutoAdvance(solved, 3, advance, always);
  usePianoControl(active, { onHighest: advance, onLowest: repeat });
  return <AdvanceNotice always={always} countdown={countdown} help="ayuda" />;
}
const note = (midi: number) => act(() => emitNote({ type: 'on', midi, velocity: 80, t: 0, source: 'midi' }));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  advance.mockClear();
  repeat.mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('avance automático', () => {
  it('cuenta tres segundos y avanza una sola vez', () => {
    render(<Example solved={1} />);
    expect(screen.getByText('Sigue en 3…')).toBeTruthy();
    wait(2500);
    expect(advance).not.toHaveBeenCalled();
    wait(5000);
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it('sin nada resuelto no cuenta', () => {
    render(<Example solved={0} />);
    wait(10_000);
    expect(advance).not.toHaveBeenCalled();
  });

  it('si sigues tocando, la cuenta empieza otra vez', () => {
    render(<Example solved={1} />);
    wait(2500);
    note(60);
    wait(2500);
    expect(advance).not.toHaveBeenCalled();
    wait(1000);
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it('el ratón y «Quedarme aquí» la detienen', () => {
    render(<Example solved={1} />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Quedarme aquí' }));
    wait(10_000);
    expect(advance).not.toHaveBeenCalled();
    expect(screen.getByText('ayuda')).toBeTruthy();
  });

  it('en el modo exposición nada la detiene ni la reinicia', () => {
    render(<Example solved={1} always />);
    expect(screen.queryByRole('button', { name: 'Quedarme aquí' })).toBeNull();
    wait(2500);
    note(60);
    fireEvent.pointerDown(document.body);
    fireEvent.keyDown(document.body, { key: 'a' });
    wait(600);
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it('la tecla más grave repite y detiene la cuenta; la más aguda avanza al momento', () => {
    render(<Example solved={1} />);
    note(36);
    expect(repeat).toHaveBeenCalledTimes(1);
    wait(10_000);
    expect(advance).not.toHaveBeenCalled();
    note(96);
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it('mientras hay que tocar, las teclas de los extremos son notas como cualquiera', () => {
    render(<Example solved={0} active={false} />);
    note(36);
    note(96);
    expect(repeat).not.toHaveBeenCalled();
    expect(advance).not.toHaveBeenCalled();
  });
});
