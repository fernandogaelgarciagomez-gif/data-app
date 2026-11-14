import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserError, userMessage } from './errors';

const logged = vi.fn<(...parts: unknown[]) => void>();

beforeEach(() => {
  logged.mockClear();
  vi.spyOn(console, 'error').mockImplementation(logged);
});
afterEach(() => vi.restoreAllMocks());

describe('userMessage', () => {
  it('un error escrito para el alumno se muestra tal cual', () => {
    expect(userMessage(new UserError('El archivo pesa más de 10 MB.'), 'No se pudo importar.')).toBe('El archivo pesa más de 10 MB.');
    expect(logged).not.toHaveBeenCalled();
  });

  it('un error del navegador o de una biblioteca no se muestra: sale el mensaje de respaldo y el error va a la consola', () => {
    const error = new TypeError('Failed to fetch');
    expect(userMessage(error, 'No se pudo abrir la partitura.')).toBe('No se pudo abrir la partitura.');
    expect(logged).toHaveBeenCalledWith('No se pudo abrir la partitura.', error);
    expect(userMessage('texto suelto', 'No se pudo guardar.')).toBe('No se pudo guardar.');
    expect(userMessage(undefined, 'No se pudo guardar.')).toBe('No se pudo guardar.');
  });

  it('si el navegador se quedó sin espacio, lo dice, aunque el error venga envuelto', () => {
    const full = Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' });
    expect(userMessage(full, 'No se pudo guardar.')).toContain('No queda espacio');
    const wrapped = Object.assign(new Error('Transaction aborted'), { name: 'AbortError', inner: full });
    expect(userMessage(wrapped, 'No se pudo guardar.')).toContain('No queda espacio');
  });

  it('UserError sigue siendo un Error', () => {
    const error = new UserError('Máximo 10 páginas por partitura.');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('UserError');
  });
});
