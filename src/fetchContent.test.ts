import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fetchContent } from './fetchContent';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('si una petición se queda sin respuesta, la pide otra vez', async () => {
  const answer = new Response('{}');
  const fetchMock = vi
    .fn()
    .mockImplementationOnce((_url: string, { signal }: RequestInit) => new Promise((_, reject) => signal!.addEventListener('abort', () => reject(new Error('cancelada')))))
    .mockResolvedValueOnce(answer);
  vi.stubGlobal('fetch', fetchMock);
  const pending = fetchContent('/contenido/unidades.json');
  await vi.advanceTimersByTimeAsync(6000);
  expect(await pending).toBe(answer);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('sin conexión falla de inmediato, sin esperar ni repetir', async () => {
  const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
  vi.stubGlobal('fetch', fetchMock);
  await expect(fetchContent('/x')).rejects.toThrow('Failed to fetch');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
