import { afterEach, describe, expect, it, vi } from 'vitest';

// El piano trae Tone.js, que no hace falta para estas pruebas
vi.mock('../audio/piano', () => ({ SAMPLE_URLS: [] }));

const { keepProgress, offlineStatus } = await import('./offline');

function stubStorage(storage: Partial<StorageManager> | undefined) {
  vi.stubGlobal('navigator', { storage });
}

afterEach(() => vi.unstubAllGlobals());

describe('keepProgress', () => {
  it('pide al navegador que no borre lo guardado', async () => {
    const persist = vi.fn(async () => true);
    stubStorage({ persisted: async () => false, persist });
    expect(await keepProgress()).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
  });

  it('si ya está protegido, no lo vuelve a pedir', async () => {
    const persist = vi.fn(async () => true);
    stubStorage({ persisted: async () => true, persist });
    expect(await keepProgress()).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('si el navegador dice que no, o no sabe, o falla, la app sigue', async () => {
    stubStorage({ persisted: async () => false, persist: async () => false });
    expect(await keepProgress()).toBe(false);
    stubStorage(undefined);
    expect(await keepProgress()).toBe(false);
    stubStorage({ persisted: () => Promise.reject(new Error('bloqueado')), persist: async () => true });
    expect(await keepProgress()).toBe(false);
  });
});

describe('offlineStatus', () => {
  it('sin service worker dice que no se puede guardar la app, pero sí si el progreso está protegido', async () => {
    stubStorage({ persisted: async () => true });
    expect(await offlineStatus()).toEqual({ supported: false, app: false, piano: 0, pianoTotal: 0, kept: true });
  });
});
