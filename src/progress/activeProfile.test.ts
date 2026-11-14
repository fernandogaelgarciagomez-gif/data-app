// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { activeProfile, useProgressStore } from './progress';

afterEach(() => {
  vi.useRealTimers();
  useProgressStore.setState({ profileId: null });
});

describe('activeProfile', () => {
  it('con el perfil ya cargado responde de inmediato', async () => {
    useProgressStore.setState({ profileId: 7 });
    await expect(activeProfile()).resolves.toBe(7);
  });

  it('si la app apenas está abriendo, espera a que cargue', async () => {
    useProgressStore.setState({ profileId: null });
    const waiting = activeProfile();
    useProgressStore.setState({ ready: true });
    useProgressStore.setState({ profileId: 3 });
    await expect(waiting).resolves.toBe(3);
  });

  it('si nunca carga, avisa con un mensaje que se puede mostrar', async () => {
    vi.useFakeTimers();
    useProgressStore.setState({ profileId: null });
    const waiting = activeProfile(1000);
    // La espera se arma antes de adelantar el reloj, para que el rechazo ya tenga quién lo atienda
    await Promise.all([expect(waiting).rejects.toThrow('No se pudo abrir tu perfil'), vi.advanceTimersByTimeAsync(1000)]);
  });
});
