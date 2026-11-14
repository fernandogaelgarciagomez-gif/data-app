// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

let broken = true;
let failure = 'falló el dibujo';
function Screen() {
  if (broken) throw new Error(failure);
  return <p>Pantalla lista</p>;
}

const reported = vi.fn<(error: unknown) => void>();

beforeEach(() => {
  broken = true;
  failure = 'falló el dibujo';
  reported.mockClear();
  vi.stubGlobal('reportError', reported);
  // React escribe en la consola cada error que atrapa una barrera
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('muestra lo de adentro cuando nada falla', () => {
    broken = false;
    render(<ErrorBoundary resetKey="/"><Screen /></ErrorBoundary>);
    expect(screen.getByText('Pantalla lista')).toBeTruthy();
    expect(reported).not.toHaveBeenCalled();
  });

  it('si la pantalla falla, avisa en su lugar y reporta el error', () => {
    render(<ErrorBoundary resetKey="/"><Screen /></ErrorBoundary>);
    expect(screen.getByRole('alert').textContent).toContain('Esta pantalla tuvo un problema');
    expect(reported).toHaveBeenCalledWith(expect.objectContaining({ message: 'falló el dibujo' }));
  });

  it('Intentar otra vez vuelve a dibujar la pantalla', () => {
    render(<ErrorBoundary resetKey="/"><Screen /></ErrorBoundary>);
    broken = false;
    fireEvent.click(screen.getByRole('button', { name: 'Intentar otra vez' }));
    expect(screen.getByText('Pantalla lista')).toBeTruthy();
  });

  it('sigue avisando si al intentar otra vez vuelve a fallar', () => {
    render(<ErrorBoundary resetKey="/"><Screen /></ErrorBoundary>);
    fireEvent.click(screen.getByRole('button', { name: 'Intentar otra vez' }));
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('al cambiar de pantalla se quita el aviso', () => {
    const { rerender } = render(<ErrorBoundary resetKey="/libre"><Screen /></ErrorBoundary>);
    expect(screen.getByRole('alert')).toBeTruthy();
    broken = false;
    rerender(<ErrorBoundary resetKey="/ajustes"><Screen /></ErrorBoundary>);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Pantalla lista')).toBeTruthy();
  });

  it.each([
    'Failed to fetch dynamically imported module: https://data.test/assets/ScoreScreen-abc.js',
    'error loading dynamically imported module: https://data.test/assets/ScoreScreen-abc.js',
    'Importing a module script failed.',
    'Unable to preload CSS for /assets/ScoreScreen-abc.css',
  ])('si no llegó el archivo de la pantalla, solo ofrece recargar: %s', (message) => {
    failure = message;
    render(<ErrorBoundary resetKey="/"><Screen /></ErrorBoundary>);
    expect(screen.getByRole('alert').textContent).toContain('Esta pantalla no se pudo descargar');
    expect(screen.queryByRole('button', { name: 'Intentar otra vez' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Recargar la página' })).toBeTruthy();
    expect(reported).toHaveBeenCalled();
  });
});
