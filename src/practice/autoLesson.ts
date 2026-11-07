// Lección automática para cualquier partitura (docs/modulos/03-practica.md, "Lección automática"):
// la pieza se parte en tramos; cada tramo se practica con cada mano, primero nota por nota (modo espera) y luego
// despacio con el metrónomo, y después con las dos manos juntas;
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
  /** Velocidad en % del tempo de la partitura (uno de los valores de SPEEDS; 100 en los pasos de espera). */
  speed: number;
  /** Precisión mínima (%) para pasar al siguiente paso. */
  minimo: number;
};

export type AutoLesson = { sections: AutoSection[]; steps: AutoStep[] };

/** Un tramo tiene como máximo estos compases… */
export const MAX_SECTION_MEASURES = 4;
/** …y, si tiene al menos dos compases, no más de estos momentos con notas (en piezas con muchas notas, tramos más cortos). */
export const MAX_SECTION_ONSETS = 16;

export const SLOW_SPEED = 60;
export const TOGETHER_SPEED = 70;
export const ONE_HAND_SECOND_SPEED = 85;
export const JOIN_SPEED = 80;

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

/** Arma los pasos de la lección automática de una partitura. */
export function buildAutoLesson(score: ParsedScore): AutoLesson {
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
            speed: 100,
            minimo: MINIMUM,
          },
          {
            kind: 'mano',
            label,
            title: `Mano ${HAND_NAME[hand]}, despacio`,
            detail: `Toca ${where} solo con la mano ${HAND_NAME[hand]}, al ${SLOW_SPEED} %. La mano ${HAND_NAME[OTHER[hand]]} la toca la app.`,
            from,
            to,
            hands: hand,
            mode: 'tiempo',
            speed: SLOW_SPEED,
            minimo: SLOW_MINIMUM,
          },
        );
      }
      steps.push({
        kind: 'tramo',
        label,
        title: 'Las dos manos juntas',
        detail: `Ahora junta las manos en ${where}, al ${TOGETHER_SPEED} %.`,
        from,
        to,
        hands: 'both',
        mode: 'tiempo',
        speed: TOGETHER_SPEED,
        minimo: MINIMUM,
      });
    } else if (hands.size === 1) {
      steps.push(
        {
          kind: 'tramo',
          label,
          title: 'Nota por nota',
          detail: `Toca ${where}. La partitura te espera en cada nota: no hay prisa.`,
          from,
          to,
          hands: 'both',
          mode: 'espera',
          speed: 100,
          minimo: MINIMUM,
        },
        {
          kind: 'tramo',
          label,
          title: 'Despacio',
          detail: `Ahora con el metrónomo: toca ${where} al ${SLOW_SPEED} %.`,
          from,
          to,
          hands: 'both',
          mode: 'tiempo',
          speed: SLOW_SPEED,
          minimo: SLOW_MINIMUM,
        },
        {
          kind: 'tramo',
          label,
          title: 'Un poco más rápido',
          detail: `Otra vez ${where}, ahora al ${ONE_HAND_SECOND_SPEED} %.`,
          from,
          to,
          hands: 'both',
          mode: 'tiempo',
          speed: ONE_HAND_SECOND_SPEED,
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
        detail: `Toca ${measuresText(start, to)} sin detenerte, al ${JOIN_SPEED} %.`,
        from: start,
        to,
        hands: 'both',
        mode: 'tiempo',
        speed: JOIN_SPEED,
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
      detail: `Toca toda la pieza al ${JOIN_SPEED} %.`,
      from: first,
      to: last,
      hands: 'both',
      mode: 'tiempo',
      speed: JOIN_SPEED,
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
    speed: 100,
    minimo: MINIMUM,
  });
  return { sections, steps };
}

/** Huella de los pasos: si la partitura cambia (por ejemplo, al corregirla), el avance guardado ya no sirve. */
export function lessonSignature(lesson: AutoLesson): string {
  return lesson.steps.map((step) => `${step.from}-${step.to}-${step.hands}-${step.mode}-${step.speed}`).join('|');
}
