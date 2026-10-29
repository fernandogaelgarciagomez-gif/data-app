import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from './storage';

// Mejor intento por partitura en modo tiempo, para la comparación de los resultados.
// En la semana 5 pasa a IndexedDB con el resto del progreso (docs/06-modelo-de-datos.md).

export type BestAttempt = { precision: number; stars: number; at: number };

type PracticeState = {
  best: Record<string, BestAttempt>;
  /** Guarda el intento si es el mejor. Devuelve el récord anterior (o undefined si no había). */
  record: (scoreId: string, attempt: BestAttempt) => BestAttempt | undefined;
};

export const usePracticeStore = create<PracticeState>()(
  persist(
    (set, get) => ({
      best: {},
      record: (scoreId, attempt) => {
        const previous = get().best[scoreId];
        if (!previous || attempt.precision > previous.precision) set((state) => ({ best: { ...state.best, [scoreId]: attempt } }));
        return previous;
      },
    }),
    { name: 'data.practica', storage: createJSONStorage(() => safeStorage) },
  ),
);
