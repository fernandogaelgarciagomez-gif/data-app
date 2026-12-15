// Modo espera (docs/modulos/03-practica.md): la partitura solo avanza cuando tocas la nota correcta.
// No hay tiempo que cumplir; se cuentan los errores y el tiempo total.
import { starsFor } from './grader';
import type { Hands, RunPlan } from './session';

export type WaitState = {
  /** Posiciones de la partitura resueltas (una posición puede ser un acorde). */
  correct: number;
  errors: number;
  /** Todas las equivocadas, también las de la entrada, que no cuentan como error. */
  slips: number;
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
  return { correct: 0, errors: 0, slips: 0, startedAt: null, finishedAt: null, lastWrong: null };
}

/**
 * Procesa una nota tocada.
 * @param expected notas de la posición actual (un acorde si son varias)
 * @param held teclas presionadas en este momento, incluida la que acaba de llegar
 * @param counted `false` en la entrada: avanza y avisa igual, pero no suma aciertos ni errores
 */
export function waitNoteOn(state: WaitState, expected: number[], held: Iterable<number>, midi: number, t: number, counted = true): WaitStep {
  if (state.finishedAt !== null || expected.length === 0) return { state, advance: false, wrong: false };
  const startedAt = state.startedAt ?? t;

  if (!expected.includes(midi)) {
    return {
      state: { ...state, startedAt, errors: state.errors + (counted ? 1 : 0), slips: state.slips + 1, lastWrong: { midi, t } },
      advance: false,
      wrong: true,
    };
  }

  // Un acorde cuenta cuando todas sus notas están presionadas al mismo tiempo.
  const pressed = new Set(held);
  pressed.add(midi);
  if (!expected.every((note) => pressed.has(note))) return { state: { ...state, startedAt }, advance: false, wrong: false };

  return { state: { ...state, startedAt, correct: state.correct + (counted ? 1 : 0), lastWrong: null }, advance: true, wrong: false };
}

/** De memoria: se quedó en blanco y la app le da la nota. Cuenta como un error, menos en la entrada. */
export function waitHelp(state: WaitState, counted = true): WaitState {
  return state.finishedAt !== null ? state : { ...state, errors: state.errors + (counted ? 1 : 0), lastWrong: null };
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

const EPSILON = 1e-6;

export type WaitTarget = {
  /** Notas que hay que tocar en la posición del cursor. */
  expected: number[];
  /** El cursor está antes del tramo elegido: hay que llevarlo al inicio del tramo. */
  beforeSpan: boolean;
  /** El cursor ya pasó el tramo elegido: la práctica terminó. */
  pastSpan: boolean;
  /** El cursor va en la entrada: se toca, pero no cuenta. */
  inLead: boolean;
};

/**
 * Qué pide el modo espera en una posición del cursor, con el tramo y la mano elegidos.
 * Con las dos manos se usa lo que hay bajo el cursor de la partitura; con una mano, solo las notas de esa mano
 * que empiezan en esa posición (las notas que siguen por una ligadura ya vienen unidas en la línea de tiempo).
 * Una posición sin notas de la mano elegida queda vacía y se salta sola, como un silencio.
 */
export function waitTarget(cursorExpected: number[], beat: number, hands: Hands, plan: RunPlan | null): WaitTarget {
  if (!plan) return { expected: cursorExpected, beforeSpan: false, pastSpan: false, inLead: false };
  const end = plan.offsetBeats + plan.lengthBeats;
  const beforeSpan = beat < plan.offsetBeats - EPSILON;
  const pastSpan = plan.lengthBeats > 0 && beat > end - EPSILON;
  if (beforeSpan || pastSpan) return { expected: [], beforeSpan, pastSpan, inLead: false };
  const inLead = beat < plan.offsetBeats + plan.leadBeats - EPSILON;
  if (hands === 'both') return { expected: cursorExpected, beforeSpan, pastSpan, inLead };
  const here = plan.expected.filter((note) => Math.abs(note.startBeats + plan.offsetBeats - beat) < EPSILON).map((note) => note.midi);
  return { expected: [...new Set(here)].sort((a, b) => a - b), beforeSpan, pastSpan, inLead };
}
