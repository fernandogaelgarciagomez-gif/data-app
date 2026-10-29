// Cómo se comparan las notas de las lecciones con lo que toca el alumno (docs/06-modelo-de-datos.md,
// "Cómo se escriben las notas"). Sin pantalla, para poder probarlo.
import { parseNote } from '../music/notes';

export type NoteSpec = { any: true } | { any: false; pitchClass: number; midi: number | null };

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C4" → Do4; "C" → cualquier Do; "Bb" = "A#"; "*" → cualquier tecla. La figura ("/w") se ignora. */
export function parseSpec(text: string): NoteSpec {
  const name = text.split('/')[0].trim();
  if (name === '*') return { any: true };
  const withOctave = /\d$/.test(name) ? parseNote(name.replace('n', '')) : null;
  if (withOctave !== null) return { any: false, pitchClass: withOctave % 12, midi: withOctave };
  const match = /^([A-G])([#bn]?)$/.exec(name);
  if (!match) throw new Error(`Nota inválida en la lección: ${text}`);
  const alter = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return { any: false, pitchClass: (STEPS[match[1]] + alter + 12) % 12, midi: null };
}

export function matchesSpec(spec: NoteSpec, midi: number): boolean {
  if (spec.any) return true;
  return spec.midi !== null ? spec.midi === midi : spec.pitchClass === midi % 12;
}

/** La nota tiene el nombre correcto pero en otra octava: puede que el teclado esté transpuesto. */
function wrongOctave(spec: NoteSpec, midi: number): boolean {
  return !spec.any && spec.midi !== null && spec.pitchClass === midi % 12 && spec.midi !== midi;
}

export const SOFT_MAX = 55;
export const LOUD_MIN = 85;

export type PruebaloStep = {
  esperado?: string[];
  algunaDe?: string[];
  todas?: string[];
  acorde?: string[];
  rango?: [string, string];
  fuerza?: 'suave' | 'fuerte';
};

export type PruebaloState = {
  /** Posición en `esperado`. */
  index: number;
  /** Teclas ya tocadas de `todas`. */
  found: number[];
  done: boolean;
  errors: number;
};

export type PruebaloOutcome = 'progress' | 'done' | 'wrong' | 'ignored';
export type WrongReason = 'nota' | 'octava' | 'suave' | 'fuerte';

export function createPruebalo(): PruebaloState {
  return { index: 0, found: [], done: false, errors: 0 };
}

/** Teclas que hay que encontrar en un paso `todas`, dentro del teclado y del rango. */
export function targetsForAll(step: PruebaloStep, keyboard: { low: number; high: number }): number[] {
  const specs = (step.todas ?? []).map(parseSpec);
  const [low, high] = rangeOf(step, keyboard);
  const targets: number[] = [];
  for (let midi = low; midi <= high; midi++) if (specs.some((spec) => matchesSpec(spec, midi))) targets.push(midi);
  return targets;
}

function rangeOf(step: PruebaloStep, keyboard: { low: number; high: number }): [number, number] {
  if (!step.rango) return [keyboard.low, keyboard.high];
  const low = parseNote(step.rango[0]) ?? keyboard.low;
  const high = parseNote(step.rango[1]) ?? keyboard.high;
  return [Math.max(low, keyboard.low), Math.min(high, keyboard.high)];
}

function forceProblem(step: PruebaloStep, velocity: number): WrongReason | null {
  if (step.fuerza === 'suave' && velocity > SOFT_MAX) return 'suave';
  if (step.fuerza === 'fuerte' && velocity < LOUD_MIN) return 'fuerte';
  return null;
}

/**
 * Procesa una nota en un paso "Pruébalo".
 * @param held teclas presionadas ahora, incluida la que llegó (para `acorde`)
 */
export function pruebaloNoteOn(
  step: PruebaloStep,
  state: PruebaloState,
  midi: number,
  velocity: number,
  held: Iterable<number>,
  keyboard: { low: number; high: number },
): { state: PruebaloState; outcome: PruebaloOutcome; reason?: WrongReason } {
  if (state.done) return { state, outcome: 'ignored' };
  const [low, high] = rangeOf(step, keyboard);
  if (step.rango && (midi < low || midi > high)) return { state, outcome: 'ignored' };
  const wrong = (reason: WrongReason) => ({ state: { ...state, errors: state.errors + 1 }, outcome: 'wrong' as const, reason });
  const force = forceProblem(step, velocity);

  if (step.esperado) {
    const spec = parseSpec(step.esperado[state.index]);
    if (!matchesSpec(spec, midi)) return wrong(wrongOctave(spec, midi) ? 'octava' : 'nota');
    if (force) return wrong(force);
    const index = state.index + 1;
    const done = index >= step.esperado.length;
    return { state: { ...state, index, done }, outcome: done ? 'done' : 'progress' };
  }

  if (step.algunaDe) {
    const specs = step.algunaDe.map(parseSpec);
    if (!specs.some((spec) => matchesSpec(spec, midi))) return wrong(specs.some((spec) => wrongOctave(spec, midi)) ? 'octava' : 'nota');
    if (force) return wrong(force);
    return { state: { ...state, done: true }, outcome: 'done' };
  }

  if (step.todas) {
    const targets = targetsForAll(step, keyboard);
    if (!targets.includes(midi)) return wrong('nota');
    if (force) return wrong(force);
    if (state.found.includes(midi)) return { state, outcome: 'ignored' };
    const found = [...state.found, midi];
    const done = targets.every((target) => found.includes(target));
    return { state: { ...state, found, done }, outcome: done ? 'done' : 'progress' };
  }

  if (step.acorde) {
    const specs = step.acorde.map(parseSpec);
    if (!specs.some((spec) => matchesSpec(spec, midi))) return wrong('nota');
    if (force) return wrong(force);
    const pressed = [...held, midi];
    const done = specs.every((spec) => pressed.some((key) => matchesSpec(spec, key)));
    return { state: { ...state, done }, outcome: done ? 'done' : 'progress' };
  }

  return { state, outcome: 'ignored' };
}

/** Intervalos del entrenamiento de oído, en semitonos. */
export const INTERVALS: Record<string, { semitones: number; name: string }> = {
  '2m': { semitones: 1, name: 'segunda menor' },
  '2M': { semitones: 2, name: 'segunda mayor' },
  '3m': { semitones: 3, name: 'tercera menor' },
  '3M': { semitones: 4, name: 'tercera mayor' },
  '4J': { semitones: 5, name: 'cuarta justa' },
  '5J': { semitones: 7, name: 'quinta justa' },
  '6M': { semitones: 9, name: 'sexta mayor' },
  '8J': { semitones: 12, name: 'octava' },
};

/** Una ronda de oído: una nota de Do4 a Sol4 y un intervalo de las opciones, hacia arriba. */
export function earRound(options: string[], random: () => number = Math.random): { root: number; code: string; top: number } {
  const roots = [60, 62, 64, 65, 67];
  const root = roots[Math.floor(random() * roots.length)];
  const code = options[Math.floor(random() * options.length)];
  return { root, code, top: root + (INTERVALS[code]?.semitones ?? 0) };
}

/** Aciertos necesarios en un paso de oído: los del paso o el 80 % de las rondas. */
export function earGoal(rounds: number, goal?: number): number {
  return goal ?? Math.ceil(rounds * 0.8);
}

const NATURALS = new Set([0, 2, 4, 5, 7, 9, 11]);

/** Teclas blancas del rango, para el juego de lectura. */
export function readingPool(rango: [string, string]): number[] {
  const low = parseNote(rango[0]) ?? 60;
  const high = parseNote(rango[1]) ?? 67;
  const pool: number[] = [];
  for (let midi = low; midi <= high; midi++) if (NATURALS.has(midi % 12)) pool.push(midi);
  return pool;
}

/** Siguiente nota al azar del juego de lectura, distinta de la anterior. */
export function nextReadingNote(pool: number[], previous: number | null, random: () => number = Math.random): number {
  const options = pool.length > 1 ? pool.filter((midi) => midi !== previous) : pool;
  return options[Math.floor(random() * options.length)];
}
