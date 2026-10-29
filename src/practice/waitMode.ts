// Modo espera (docs/modulos/03-practica.md): la partitura solo avanza cuando tocas la nota correcta.
// No hay tiempo que cumplir; se cuentan los errores y el tiempo total.
import { starsFor } from './grader';

export type WaitState = {
  /** Posiciones de la partitura resueltas (una posición puede ser un acorde). */
  correct: number;
  errors: number;
  startedAt: number | null;
  finishedAt: number | null;
  lastWrong: { midi: number; t: number } | null;
};

export type WaitStep = {
  state: WaitState;
  /** La posición quedó resuelta: hay que avanzar el cursor. */
  advance: boolean;
  wrong: boolean;
};

export function createWaitState(): WaitState {
  return { correct: 0, errors: 0, startedAt: null, finishedAt: null, lastWrong: null };
}

/**
 * Procesa una nota tocada.
 * @param expected notas de la posición actual (un acorde si son varias)
 * @param held teclas presionadas en este momento, incluida la que acaba de llegar
 */
export function waitNoteOn(state: WaitState, expected: number[], held: Iterable<number>, midi: number, t: number): WaitStep {
  if (state.finishedAt !== null || expected.length === 0) return { state, advance: false, wrong: false };
  const startedAt = state.startedAt ?? t;

  if (!expected.includes(midi)) {
    return {
      state: { ...state, startedAt, errors: state.errors + 1, lastWrong: { midi, t } },
      advance: false,
      wrong: true,
    };
  }

  // Un acorde cuenta cuando todas sus notas están presionadas al mismo tiempo.
  const pressed = new Set(held);
  pressed.add(midi);
  if (!expected.every((note) => pressed.has(note))) return { state: { ...state, startedAt }, advance: false, wrong: false };

  return { state: { ...state, startedAt, correct: state.correct + 1, lastWrong: null }, advance: true, wrong: false };
}

/** Marca el final (el cursor llegó al final de la partitura). */
export function finishWait(state: WaitState, t: number): WaitState {
  return state.finishedAt === null ? { ...state, finishedAt: t } : state;
}

export type WaitResult = { correct: number; errors: number; totalMs: number; precision: number; stars: 0 | 1 | 2 | 3; passed: boolean };

/** Precisión en modo espera = posiciones correctas / (correctas + errores). */
export function waitResult(state: WaitState): WaitResult {
  const attempts = state.correct + state.errors;
  const precision = attempts === 0 ? 0 : state.correct / attempts;
  const totalMs = state.startedAt !== null && state.finishedAt !== null ? state.finishedAt - state.startedAt : 0;
  return { correct: state.correct, errors: state.errors, totalMs, precision, stars: starsFor(precision), passed: precision >= 0.8 };
}
