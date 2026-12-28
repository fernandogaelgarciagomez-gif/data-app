// Lección automática para cualquier partitura (docs/modulos/03-practica.md, "Lección automática"):
// la pieza se parte en tramos; cada tramo se practica con cada mano y después con las dos juntas, siempre primero nota
// por nota (modo espera) y luego con el metrónomo, subiendo una escalera de velocidades que depende del tempo de la pieza.
// Antes del metrónomo se ensayan los cambios de posición difíciles; después el tramo se toca de memoria y se conecta con lo
// anterior. Los tramos son las partes de un nivel, y el último nivel es toda la pieza. Cada tramo se toca desde el último
// compás que ya se sabe (la entrada), para ensayar también cómo se llega.
import type { Hand, ParsedScore } from '../score/timeline';
import { hardMoves, moveText, type HandMove } from './moves';
import { handsIn, planRun, type Hands } from './session';

export type AutoSection = { from: number; to: number };

export type AutoStepKind = 'mano' | 'cambio' | 'tramo' | 'memoria' | 'unir' | 'completa';

export type AutoStepMode = 'espera' | 'tiempo' | 'cambio';

export type AutoStep = {
  kind: AutoStepKind;
  /** Arriba del título: "Nivel 1 · Parte 2" o "Toda la canción". */
  label: string;
  title: string;
  /** Qué hacer, en una o dos frases cortas. */
  detail: string;
  from: number;
  to: number;
  /** El compás anterior a la parte: se toca antes de lo nuevo, sin calificar, si ya se aprendió (`entryFor`). */
  entry?: number;
  hands: Hands;
  /** Espera: la partitura espera cada nota. Tiempo: con el metrónomo. Cambio: solo el movimiento de una posición a otra. */
  mode: AutoStepMode;
  /** Sin ver la partitura ni las teclas. */
  memory?: boolean;
  /** En los pasos de cambio: los movimientos que se ensayan. */
  moves?: HandMove[];
  /**
   * Con el metrónomo: las velocidades del paso, en pulsos por minuto, de la más lenta a la más rápida. Se sube al lograr
   * cada una y el paso se supera con la última. Vacía en los pasos de espera.
   */
  ladder: number[];
  /** Precisión mínima (%) para pasar al siguiente paso. */
  minimo: number;
};

/** Una parte del nivel (un tramo), o su cierre; `steps` son posiciones en `AutoLesson.steps`. */
export type AutoBlock = AutoSection & { title: string; steps: number[] };

export type AutoLevel = AutoSection & { title: string; blocks: AutoBlock[] };

export type AutoLesson = { sections: AutoSection[]; levels: AutoLevel[]; steps: AutoStep[] };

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

/**
 * Cuántas partes lleva cada nivel: con muchas, los niveles crecen hasta cinco partes y se reparten parejo, para que
 * ninguno quede con una sola.
 */
export function levelSizes(parts: number): number[] {
  if (parts <= 3) return parts > 0 ? [parts] : [];
  const size = Math.min(5, Math.max(3, Math.ceil(Math.sqrt(parts))));
  const levels = Math.ceil(parts / size);
  return Array.from({ length: levels }, (_, i) => Math.floor(parts / levels) + (i < parts % levels ? 1 : 0));
}

/**
 * El compás con el que se entra a una parte: el último de la anterior. No hay si esa mano no toca nada en él, o si en la
 * partitura no suena justo antes de la parte.
 */
function entryMeasure(score: ParsedScore, previous: AutoSection | undefined, section: AutoSection, hands: Hands): number | undefined {
  if (!previous) return undefined;
  const alone = planRun(score.notes, score.measures, { ...section, hands });
  const joined = planRun(score.notes, score.measures, { from: previous.to, to: section.to, hands, newFrom: section.from });
  const follows = joined.measures.length === alone.measures.length + 1 && joined.measures[0].number === previous.to && joined.leadBeats > 0;
  return follows && joined.expected.some((note) => note.startBeats < joined.leadBeats - EPSILON) ? previous.to : undefined;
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

/** Arma los niveles y los pasos de la lección automática de una partitura, con su tempo en negras por minuto. */
export function buildAutoLesson(score: ParsedScore, tempo: number): AutoLesson {
  const handLadder = speedLadder(tempo, true);
  const fullLadder = speedLadder(tempo);
  const joinTempo = Math.max(1, Math.round((tempo * JOIN_SPEED) / 100));
  const sections = splitSections(score);
  const steps: AutoStep[] = [];
  const levels: AutoLevel[] = [];
  if (sections.length === 0) return { sections, levels, steps };

  const first = sections[0].from;
  const last = sections[sections.length - 1].to;
  const isWhole = (from: number, to: number) => from === first && to === last;
  const add = (block: AutoBlock, step: AutoStep) => {
    block.steps.push(steps.length);
    steps.push(step);
  };

  let done = 0;
  levelSizes(sections.length).forEach((size, levelIndex) => {
    const parts = sections.slice(done, done + size);
    const level: AutoLevel = { title: `Nivel ${levelIndex + 1}`, from: parts[0].from, to: parts[size - 1].to, blocks: [] };
    levels.push(level);

    parts.forEach((section, partIndex) => {
      const { from, to } = section;
      const where = measuresText(from, to);
      const block: AutoBlock = { title: `Parte ${partIndex + 1}`, from, to, steps: [] };
      level.blocks.push(block);
      const common = { label: `${level.title} · ${block.title}`, from, to };
      const plan = planRun(score.notes, score.measures, { from, to, hands: 'both' });
      const hands = handsIn(plan.expected);
      const together = hands.size === 2;
      const previous = sections[done + partIndex - 1];
      const entry = entryMeasure(score, previous, section, 'both');

      /** Los movimientos difíciles de una mano, si los hay: antes del metrónomo, para que la mano ya sepa el camino. */
      const addMoves = (hand: Hand) => {
        const moves = hardMoves(score.notes, hand, plan.offsetBeats, plan.offsetBeats + plan.lengthBeats);
        if (moves.length === 0) return;
        add(block, {
          ...common,
          kind: 'cambio',
          title: together ? `Mano ${HAND_NAME[hand]}, cambios de posición` : 'Cambios de posición',
          detail: `La mano ${HAND_NAME[hand]} ${[...new Set(moves.map(moveText))].join(' y ')}. Ensaya solo el movimiento: hay una pausa para llegar antes de tocar.`,
          hands: together ? hand : 'both',
          mode: 'cambio',
          moves,
          ladder: [],
          minimo: SLOW_MINIMUM,
        });
      };

      if (together) {
        for (const hand of ['right', 'left'] as const) {
          const handEntry = entryMeasure(score, previous, section, hand);
          add(block, {
            ...common,
            kind: 'mano',
            title: `Mano ${HAND_NAME[hand]}, nota por nota`,
            entry: handEntry,
            detail: `Toca ${where} solo con la mano ${HAND_NAME[hand]}. La partitura te espera en cada nota: no hay prisa.`,
            hands: hand,
            mode: 'espera',
            ladder: [],
            minimo: MINIMUM,
          });
          addMoves(hand);
          add(block, {
            ...common,
            kind: 'mano',
            title: `Mano ${HAND_NAME[hand]}, despacio`,
            entry: handEntry,
            detail: `Toca ${where} solo con la mano ${HAND_NAME[hand]}, con el metrónomo a ${listText(handLadder)} BPM. La mano ${HAND_NAME[OTHER[hand]]} la toca la app.`,
            hands: hand,
            mode: 'tiempo',
            ladder: handLadder,
            minimo: SLOW_MINIMUM,
          });
        }
      }
      if (hands.size > 0) {
        add(block, {
          ...common,
          kind: 'tramo',
          title: together ? 'Las dos manos, nota por nota' : 'Nota por nota',
          entry,
          detail: `${together ? 'Ahora junta las manos en' : 'Toca'} ${where}. La partitura te espera en cada nota: no hay prisa.`,
          hands: 'both',
          mode: 'espera',
          ladder: [],
          minimo: MINIMUM,
        });
        if (!together) addMoves([...hands][0]);
        add(block, {
          ...common,
          kind: 'tramo',
          title: together ? 'Las dos manos, cada vez más rápido' : 'Cada vez más rápido',
          entry,
          detail: `Toca ${where} con el metrónomo a ${listText(fullLadder)} BPM. Al lograr una velocidad, sube a la siguiente.`,
          hands: 'both',
          mode: 'tiempo',
          ladder: fullLadder,
          minimo: MINIMUM,
        });
        add(block, {
          ...common,
          kind: 'memoria',
          title: 'De memoria',
          entry,
          detail: `Mira ${where} y luego tócalos sin ver: se nublan al empezar. Si te quedas en blanco, la app te da la nota.`,
          hands: 'both',
          mode: 'espera',
          memory: true,
          ladder: [],
          minimo: MINIMUM,
        });
      }

      // Cada parte se conecta con lo que ya sabes del nivel; la primera de un nivel, con la última del nivel anterior
      const start = partIndex > 0 ? level.from : sections[done - 1]?.from;
      if (start !== undefined && !isWhole(start, to)) {
        add(block, {
          ...common,
          kind: 'unir',
          title: 'Conecta con lo que ya sabes',
          detail: `Toca ${measuresText(start, to)} sin detenerte, a ${joinTempo} BPM: lo anterior y esta parte, de corrido.`,
          from: start,
          hands: 'both',
          mode: 'tiempo',
          ladder: [joinTempo],
          minimo: MINIMUM,
        });
      }
    });
    done += size;

    // Cierre: el nivel de memoria y la canción desde el principio hasta aquí
    const closing: AutoBlock = { title: 'Cierre del nivel', from: level.from, to: level.to, steps: [] };
    const label = `${level.title} · Cierre`;
    if (size > 1 && !isWhole(level.from, level.to)) {
      add(closing, {
        kind: 'memoria',
        label,
        title: `${level.title} de memoria`,
        detail: `Toca ${measuresText(level.from, level.to)} sin ver. Si te quedas en blanco, la app te da la nota.`,
        from: level.from,
        to: level.to,
        hands: 'both',
        mode: 'espera',
        memory: true,
        ladder: [],
        minimo: MINIMUM,
      });
    }
    if (levelIndex > 0 && !isWhole(first, level.to)) {
      closing.from = first;
      add(closing, {
        kind: 'unir',
        label,
        title: 'La canción hasta aquí',
        detail: `Toca desde el principio hasta el compás ${level.to}, sin detenerte, a ${joinTempo} BPM.`,
        from: first,
        to: level.to,
        hands: 'both',
        mode: 'tiempo',
        ladder: [joinTempo],
        minimo: MINIMUM,
      });
    }
    if (closing.steps.length > 0) level.blocks.push(closing);
  });

  const whole: AutoBlock = { title: 'De principio a fin', from: first, to: last, steps: [] };
  levels.push({ title: 'Toda la canción', from: first, to: last, blocks: [whole] });
  const common = { label: 'Toda la canción', from: first, to: last, hands: 'both', minimo: MINIMUM } as const;
  // Con una sola parte, la canción lenta y la de memoria ya se tocaron en ella
  const several = sections.length >= 2;
  if (several) {
    add(whole, {
      ...common,
      kind: 'completa',
      title: 'De principio a fin, sin prisa',
      detail: `Toca toda la canción a ${joinTempo} BPM.`,
      mode: 'tiempo',
      ladder: [joinTempo],
    });
  }
  add(whole, { ...common, kind: 'completa', title: 'A tiempo', detail: 'Toca toda la canción a su velocidad real.', mode: 'tiempo', ladder: [tempo] });
  if (several) {
    add(whole, {
      ...common,
      kind: 'memoria',
      title: 'De memoria, sin prisa',
      detail: 'Toca toda la canción sin ver. Si te quedas en blanco, la app te da la nota.',
      mode: 'espera',
      memory: true,
      ladder: [],
    });
  }
  add(whole, {
    ...common,
    kind: 'memoria',
    title: 'De memoria y a tiempo',
    detail: 'Toda la canción, sin ver y con el metrónomo. ¡Este es el reto final!',
    mode: 'tiempo',
    memory: true,
    ladder: [...new Set([joinTempo, tempo])],
  });
  return { sections, levels, steps };
}

/**
 * El compás de entrada de un paso, solo si ya se aprendió: se superó con las dos manos algún paso que lo incluye. Quien
 * entra directo a una parte sin haber hecho la anterior empieza en lo nuevo.
 */
export function entryFor(lesson: AutoLesson, index: number, isDone: (index: number) => boolean): number | undefined {
  const { entry } = lesson.steps[index];
  if (entry === undefined) return undefined;
  const known = lesson.steps.some((step, i) => step.hands === 'both' && step.mode !== 'cambio' && step.from <= entry && step.to >= entry && isDone(i));
  return known ? entry : undefined;
}

/** En qué nivel y bloque está un paso. */
export function locateStep(lesson: AutoLesson, index: number): { level: number; block: number } {
  for (const [level, { blocks }] of lesson.levels.entries()) {
    const block = blocks.findIndex(({ steps }) => steps.includes(index));
    if (block >= 0) return { level, block };
  }
  return { level: 0, block: 0 };
}

/** Huella de los pasos: si la partitura cambia (por ejemplo, al corregirla), el avance guardado ya no sirve tal cual. */
export function lessonSignature(lesson: AutoLesson): string {
  return lesson.steps.map(stepSignature).join('|');
}

/** Compases, manos y modo; los pasos de memoria llevan su propio modo para no confundirse con los que sí se ven. */
const stepBase = (step: AutoStep) => `${step.from}-${step.to}-${step.hands}-${step.memory ? `memoria${step.mode}` : step.mode}`;

const stepSignature = (step: AutoStep) => `${stepBase(step)}-${step.mode === 'tiempo' ? step.ladder.join('/') : 100}`;

/**
 * Pasa el avance guardado con otra huella a los pasos de ahora: no se pierde lo que sigue siendo lo mismo. Cuenta como
 * el mismo paso si son los mismos compases, manos y modo; con el metrónomo y las dos manos, además la misma velocidad
 * (las huellas anteriores a la escalera la guardaban en % del tempo).
 */
export function carryResults<T>(lesson: AutoLesson, tempo: number, oldSignature: string, oldResults: Record<number, T>): Record<number, T> {
  const old = new Map<string, T>();
  oldSignature.split('|').forEach((part, index) => {
    const match = /^(\d+-\d+)-(both|right|left)-([a-z]+)-([\d/.]+)$/.exec(part);
    if (!match || !(index in oldResults)) return;
    const [, span, hands, mode, speed] = match;
    const percent = speed.includes('/') ? null : Number(speed);
    old.set(hands !== 'both' || mode !== 'tiempo' ? `${span}-${hands}-${mode}` : part, oldResults[index]);
    if (hands === 'both' && mode === 'tiempo' && percent !== null) old.set(`${span}-both-tiempo-${Math.round((tempo * percent) / 100)}`, oldResults[index]);
  });
  const carried: Record<number, T> = {};
  lesson.steps.forEach((step, index) => {
    const result = old.get(step.hands !== 'both' || step.memory || step.mode !== 'tiempo' ? stepBase(step) : stepSignature(step));
    if (result !== undefined) carried[index] = result;
  });
  return carried;
}

/**
 * Dónde retomar cuando los pasos cambiaron: el mismo paso en que iba o, si ya no existe, el primero de esos compases. Así
 * quien iba a media canción no regresa al principio por los pasos nuevos. null si no se reconoce.
 */
export function carryIndex(lesson: AutoLesson, oldSignature: string, oldIndex: number): number | null {
  const match = /^((\d+)-(\d+)-(?:both|right|left)-[a-z]+)-/.exec(oldSignature.split('|')[oldIndex] ?? '');
  if (!match) return null;
  const same = lesson.steps.findIndex((step) => stepBase(step) === match[1]);
  const index = same >= 0 ? same : lesson.steps.findIndex((step) => step.from === Number(match[2]) && step.to === Number(match[3]));
  return index >= 0 ? index : null;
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
