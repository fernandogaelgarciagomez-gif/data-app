// Lección automática para cualquier partitura (docs/modulos/03-practica.md, "Lección automática"):
// la pieza se parte en tramos; cada tramo se practica con cada mano y después con las dos juntas, siempre primero nota
// por nota (modo espera) y luego con el metrónomo, subiendo una escalera de velocidades que depende del tempo de la pieza;
// los tramos se van uniendo de dos en dos y al final se toca toda la pieza, primero lento y luego a tiempo.
import type { ParsedScore } from '../score/timeline';
import { handsIn, planRun, type Hands } from './session';

export type AutoSection = { from: number; to: number };

export type AutoStepKind = 'mano' | 'tramo' | 'unir' | 'completa';

export type AutoStepMode = 'espera' | 'tiempo';

export type AutoStep = {
  kind: AutoStepKind;
  /** Arriba del título: "Tramo 2 de 4", "Unir tramos" o "Toda la pieza". */
  label: string;
  title: string;
  /** Qué hacer, en una o dos frases cortas. */
  detail: string;
  from: number;
  to: number;
  hands: Hands;
  /** Espera: la partitura espera cada nota. Tiempo: con el metrónomo, a la velocidad del paso. */
  mode: AutoStepMode;
  /**
   * Con el metrónomo: las velocidades del paso, en pulsos por minuto, de la más lenta a la más rápida. Se sube al lograr
   * cada una y el paso se supera con la última. Vacía en los pasos de espera.
   */
  ladder: number[];
  /** Precisión mínima (%) para pasar al siguiente paso. */
  minimo: number;
};

export type AutoLesson = { sections: AutoSection[]; steps: AutoStep[] };

/** Un tramo tiene como máximo estos compases… */
export const MAX_SECTION_MEASURES = 4;
/** …y, si tiene al menos dos compases, no más de estos momentos con notas (en piezas con muchas notas, tramos más cortos). */
export const MAX_SECTION_ONSETS = 16;

/** Hasta dónde sube cada mano sola, en % del tempo: lo demás se gana con las manos juntas. */
export const HAND_TOP_SPEED = 70;
export const JOIN_SPEED = 80;
/** La escalera empieza aquí, aunque la pieza sea lenta: más despacio cuesta seguir el pulso. */
const LADDER_START = 40;
/** Subidas como máximo: la escalera completa tiene hasta cinco velocidades. */
const MAX_RAISES = 4;
const HAND_MAX_RAISES = 2;

const SLOW_MINIMUM = 75;
const MINIMUM = 80;

const EPSILON = 1e-6;

/** "el compás 3" o "los compases 1 a 4", para leerse en voz alta. */
export function measuresText(from: number, to: number): string {
  return from === to ? `el compás ${from}` : `los compases ${from} a ${to}`;
}

/** Números de compás en el orden en que aparecen por primera vez (sin las vueltas de las repeticiones). */
function uniqueMeasures(score: ParsedScore) {
  const seen = new Set<number>();
  return score.measures.filter((measure) => !seen.has(measure.number) && seen.add(measure.number));
}

/** Momentos distintos en que empieza al menos una nota, dentro del compás (la primera vez que suena). */
function onsetsIn(score: ParsedScore, measure: { startBeats: number; beats: number }): number {
  const end = measure.startBeats + measure.beats;
  const starts = score.notes.filter((note) => note.startBeats >= measure.startBeats - EPSILON && note.startBeats < end - EPSILON).map((note) => note.startBeats);
  return new Set(starts).size;
}

/** Parte la pieza en tramos de 2 a 4 compases, más cortos cuando hay muchas notas. */
export function splitSections(score: ParsedScore): AutoSection[] {
  const measures = uniqueMeasures(score).map((measure) => ({ number: measure.number, onsets: onsetsIn(score, measure) }));
  const groups: (typeof measures)[] = [];
  let current: typeof measures = [];
  let onsets = 0;
  for (const measure of measures) {
    const full = current.length >= MAX_SECTION_MEASURES || (current.length >= 2 && onsets + measure.onsets > MAX_SECTION_ONSETS);
    if (full) {
      groups.push(current);
      current = [];
      onsets = 0;
    }
    current.push(measure);
    onsets += measure.onsets;
  }
  if (current.length > 0) groups.push(current);

  // Un tramo de un solo compás al final, o uno sin notas, se junta con el anterior
  const merged: (typeof measures)[] = [];
  for (const group of groups) {
    const silent = group.every((measure) => measure.onsets === 0);
    const previous = merged[merged.length - 1];
    if (previous && (silent || (group === groups[groups.length - 1] && group.length === 1))) previous.push(...group);
    else merged.push(group);
  }
  // Si el primero no tenía notas, se junta con el siguiente
  if (merged.length > 1 && merged[0].every((measure) => measure.onsets === 0)) merged.splice(0, 2, [...merged[0], ...merged[1]]);

  return merged.map((group) => ({ from: group[0].number, to: group[group.length - 1].number }));
}

const HAND_NAME = { right: 'derecha', left: 'izquierda' } as const;
const OTHER = { right: 'left', left: 'right' } as const;

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/**
 * Velocidades para preparar una pieza, de la primera a su tempo: 60 BPM → 40, 50, 60; 120 BPM → 50, 70, 85, 105, 120.
 * Con `hand`, la escalera corta de una mano sola, hasta el 70 % del tempo.
 */
export function speedLadder(tempo: number, hand = false): number[] {
  const top = hand ? roundTo(tempo * (HAND_TOP_SPEED / 100), 5) : tempo;
  const start = Math.max(LADDER_START, roundTo(tempo * 0.42, 10));
  // Pieza lenta: una mano no necesita escalera; las dos empiezan al 70 %
  if (start >= top) return hand ? [Math.max(1, top)] : [...new Set([Math.max(1, Math.round(tempo * 0.7)), tempo])];
  const raises = Math.min(hand ? HAND_MAX_RAISES : MAX_RAISES, Math.ceil((top - start) / (hand ? 15 : 10)));
  const middle = Array.from({ length: raises - 1 }, (_, i) => roundTo(start + ((top - start) * (i + 1)) / raises, 5));
  return [...new Set([start, ...middle, top])];
}

/** "40, 50 y 60" */
function listText(speeds: number[]): string {
  const values = speeds.map(Math.round);
  return values.length === 1 ? String(values[0]) : `${values.slice(0, -1).join(', ')} y ${values[values.length - 1]}`;
}

/** Arma los pasos de la lección automática de una partitura, con su tempo en negras por minuto. */
export function buildAutoLesson(score: ParsedScore, tempo: number): AutoLesson {
  const handLadder = speedLadder(tempo, true);
  const fullLadder = speedLadder(tempo);
  const joinTempo = Math.max(1, Math.round((tempo * JOIN_SPEED) / 100));
  const sections = splitSections(score);
  const steps: AutoStep[] = [];
  const total = sections.length;

  sections.forEach((section, index) => {
    const { from, to } = section;
    const where = measuresText(from, to);
    const label = `Tramo ${index + 1} de ${total}`;
    const notes = planRun(score.notes, score.measures, { from, to, hands: 'both' }).expected;
    const hands = handsIn(notes);

    if (hands.size === 2) {
      for (const hand of ['right', 'left'] as const) {
        steps.push(
          {
            kind: 'mano',
            label,
            title: `Mano ${HAND_NAME[hand]}, nota por nota`,
            detail: `Toca ${where} solo con la mano ${HAND_NAME[hand]}. La partitura te espera en cada nota: no hay prisa.`,
            from,
            to,
            hands: hand,
            mode: 'espera',
            ladder: [],
            minimo: MINIMUM,
          },
          {
            kind: 'mano',
            label,
            title: `Mano ${HAND_NAME[hand]}, despacio`,
            detail: `Toca ${where} solo con la mano ${HAND_NAME[hand]}, con el metrónomo a ${listText(handLadder)} BPM. La mano ${HAND_NAME[OTHER[hand]]} la toca la app.`,
            from,
            to,
            hands: hand,
            mode: 'tiempo',
            ladder: handLadder,
            minimo: SLOW_MINIMUM,
          },
        );
      }
    }
    if (hands.size > 0) {
      const together = hands.size === 2;
      steps.push(
        {
          kind: 'tramo',
          label,
          title: together ? 'Las dos manos, nota por nota' : 'Nota por nota',
          detail: `${together ? 'Ahora junta las manos en' : 'Toca'} ${where}. La partitura te espera en cada nota: no hay prisa.`,
          from,
          to,
          hands: 'both',
          mode: 'espera',
          ladder: [],
          minimo: MINIMUM,
        },
        {
          kind: 'tramo',
          label,
          title: together ? 'Las dos manos, cada vez más rápido' : 'Cada vez más rápido',
          detail: `Toca ${where} con el metrónomo a ${listText(fullLadder)} BPM. Al lograr una velocidad, sube a la siguiente.`,
          from,
          to,
          hands: 'both',
          mode: 'tiempo',
          ladder: fullLadder,
          minimo: MINIMUM,
        },
      );
    }

    // Con tres tramos o más, cada dos tramos se unen (con dos, unirlos ya es tocar toda la pieza)
    if (total >= 3 && index % 2 === 1) {
      const start = sections[index - 1].from;
      steps.push({
        kind: 'unir',
        label: 'Unir tramos',
        title: `Tramos ${index} y ${index + 1} seguidos`,
        detail: `Toca ${measuresText(start, to)} sin detenerte, a ${joinTempo} BPM.`,
        from: start,
        to,
        hands: 'both',
        mode: 'tiempo',
        ladder: [joinTempo],
        minimo: MINIMUM,
      });
    }
  });

  if (total === 0) return { sections, steps };
  const first = sections[0].from;
  const last = sections[total - 1].to;
  if (total >= 2) {
    steps.push({
      kind: 'completa',
      label: 'Toda la pieza',
      title: 'De principio a fin, sin prisa',
      detail: `Toca toda la pieza a ${joinTempo} BPM.`,
      from: first,
      to: last,
      hands: 'both',
      mode: 'tiempo',
      ladder: [joinTempo],
      minimo: MINIMUM,
    });
  }
  steps.push({
    kind: 'completa',
    label: 'Toda la pieza',
    title: 'A tiempo',
    detail: 'Toca toda la pieza a su velocidad real. ¡Este es el reto final!',
    from: first,
    to: last,
    hands: 'both',
    mode: 'tiempo',
    ladder: [tempo],
    minimo: MINIMUM,
  });
  return { sections, steps };
}

/** Huella de los pasos: si la partitura cambia (por ejemplo, al corregirla), el avance guardado ya no sirve tal cual. */
export function lessonSignature(lesson: AutoLesson): string {
  return lesson.steps.map(stepSignature).join('|');
}

const stepSignature = (step: AutoStep) => `${step.from}-${step.to}-${step.hands}-${step.mode}-${step.mode === 'espera' ? 100 : step.ladder.join('/')}`;

/**
 * Pasa el avance guardado con otra huella a los pasos de ahora: no se pierde lo que sigue siendo lo mismo. Cuenta como
 * el mismo paso si son los mismos compases, manos y modo; con el metrónomo y las dos manos, además la misma velocidad
 * (las huellas anteriores a la escalera la guardaban en % del tempo).
 */
export function carryResults<T>(lesson: AutoLesson, tempo: number, oldSignature: string, oldResults: Record<number, T>): Record<number, T> {
  const old = new Map<string, T>();
  oldSignature.split('|').forEach((part, index) => {
    const match = /^(\d+-\d+)-(both|right|left)-(espera|tiempo)-([\d/.]+)$/.exec(part);
    if (!match || !(index in oldResults)) return;
    const [, span, hands, mode, speed] = match;
    const percent = speed.includes('/') ? null : Number(speed);
    old.set(hands !== 'both' || mode === 'espera' ? `${span}-${hands}-${mode}` : part, oldResults[index]);
    if (hands === 'both' && mode === 'tiempo' && percent !== null) old.set(`${span}-both-tiempo-${Math.round((tempo * percent) / 100)}`, oldResults[index]);
  });
  const carried: Record<number, T> = {};
  lesson.steps.forEach((step, index) => {
    const base = `${step.from}-${step.to}-${step.hands}-${step.mode}`;
    const result = old.get(step.hands !== 'both' || step.mode === 'espera' ? base : stepSignature(step));
    if (result !== undefined) carried[index] = result;
  });
  return carried;
}

// ---------- La escalera de velocidades ----------

/** Después de estos intentos fallidos en la misma velocidad, se baja una. */
export const FAILS_TO_DROP = 2;

export type LadderState = { rung: number; fails: number };
/** up: sube · down: baja · again: otra vez la misma · done: logró la última velocidad. */
export type LadderMove = { move: 'up' | 'down' | 'again' | 'done'; state: LadderState };

export function climb(state: LadderState, rungs: number, passed: boolean): LadderMove {
  if (passed) return state.rung >= rungs - 1 ? { move: 'done', state: { rung: state.rung, fails: 0 } } : { move: 'up', state: { rung: state.rung + 1, fails: 0 } };
  const fails = state.fails + 1;
  if (fails >= FAILS_TO_DROP && state.rung > 0) return { move: 'down', state: { rung: state.rung - 1, fails: 0 } };
  return { move: 'again', state: { rung: state.rung, fails } };
}
