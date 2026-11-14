// Escalas y arpegios de la pestaña Herramientas (docs/modulos/08-herramientas.md): las notas de cada escala con su
// digitación, y la práctica nota por nota, de subida y de bajada. Sin pantalla, para poder probarlo.
import { gridOffset, judgePulse } from '../practice/pulse';

export type ScaleKind = 'mayor' | 'menor' | 'menor-armonica' | 'arpegio-mayor' | 'arpegio-menor';
export type ScaleHand = 'der' | 'izq';

export type Scale = {
  /** "mayor-0": tipo y nota de inicio (0 = Do … 11 = Si). */
  id: string;
  kind: ScaleKind;
  root: number;
  /** "Do mayor", "La menor", "Arpegio de Sol mayor". */
  name: string;
  /** Dedos de subida, de la nota de inicio a la misma nota una octava arriba (1 = pulgar). */
  fingers: Record<ScaleHand, number[]>;
};

export type ScaleNote = { midi: number; finger: number };

const ROOT_NAMES = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];

/** Semitonos desde la nota de inicio, de subida y con la octava. */
const STEPS: Record<ScaleKind, number[]> = {
  mayor: [0, 2, 4, 5, 7, 9, 11, 12],
  // Menor natural: la misma armadura que su relativa mayor
  menor: [0, 2, 3, 5, 7, 8, 10, 12],
  // Menor armónica: la natural con la séptima nota medio tono arriba
  'menor-armonica': [0, 2, 3, 5, 7, 8, 11, 12],
  'arpegio-mayor': [0, 4, 7, 12],
  'arpegio-menor': [0, 3, 7, 12],
};

const digits = (text: string) => [...text].map(Number);

// La digitación de siempre: el pulgar nunca cae en tecla negra y pasa por debajo después del dedo 3 o del 4.
const STANDARD = { der: '12312345', izq: '54321321' };

/** Digitación de las escalas mayores, por nota de inicio. */
const MAJOR_FINGERS: Record<number, { der: string; izq: string }> = {
  0: STANDARD,
  7: STANDARD,
  2: STANDARD,
  9: STANDARD,
  4: STANDARD,
  11: { der: '12312345', izq: '43214321' },
  5: { der: '12341234', izq: '54321321' },
  10: { der: '21231234', izq: '32143213' },
  3: { der: '31234123', izq: '32143213' },
  8: { der: '34123123', izq: '32143213' },
  1: { der: '23123412', izq: '32143213' },
  6: { der: '23412312', izq: '43213214' },
};

/** Las menores que empiezan en tecla blanca: las que se ven en un primer curso. */
const MINOR_FINGERS: Record<number, { der: string; izq: string }> = {
  9: STANDARD,
  4: STANDARD,
  2: STANDARD,
  7: STANDARD,
  0: STANDARD,
  11: { der: '12312345', izq: '43214321' },
  5: { der: '12341234', izq: '54321321' },
};

/** Arpegios de tres notas que empiezan en tecla blanca. En la izquierda, el dedo 3 va en la tercera si es tecla negra. */
const MAJOR_ARPEGGIOS: Record<number, { der: string; izq: string }> = {
  0: { der: '1235', izq: '5421' },
  5: { der: '1235', izq: '5421' },
  7: { der: '1235', izq: '5421' },
  2: { der: '1235', izq: '5321' },
  9: { der: '1235', izq: '5321' },
  4: { der: '1235', izq: '5321' },
};
const MINOR_ARPEGGIOS: Record<number, { der: string; izq: string }> = {
  9: { der: '1235', izq: '5421' },
  2: { der: '1235', izq: '5421' },
  4: { der: '1235', izq: '5421' },
};

// En el orden en que se aprenden: por el círculo de quintas, primero sostenidos y luego bemoles
const MAJOR_ORDER = [0, 7, 2, 9, 4, 11, 5, 10, 3, 8, 1, 6];
const MINOR_ORDER = [9, 4, 2, 7, 0, 11, 5];
const ARPEGGIO_ORDER = [0, 5, 7, 2, 9, 4];

function build(kind: ScaleKind, order: number[], table: Record<number, { der: string; izq: string }>, name: (root: string) => string): Scale[] {
  return order
    .filter((root) => table[root] !== undefined)
    .map((root) => ({
      id: `${kind}-${root}`,
      kind,
      root,
      name: name(ROOT_NAMES[root]),
      fingers: { der: digits(table[root].der), izq: digits(table[root].izq) },
    }));
}

/** Todas las escalas y arpegios que ofrece la herramienta. */
export const SCALES: Scale[] = [
  ...build('mayor', MAJOR_ORDER, MAJOR_FINGERS, (root) => `${root} mayor`),
  ...build('menor', MINOR_ORDER, MINOR_FINGERS, (root) => `${root} menor`),
  // La armónica se toca con los mismos dedos que la natural
  ...build('menor-armonica', MINOR_ORDER, MINOR_FINGERS, (root) => `${root} menor armónica`),
  ...build('arpegio-mayor', ARPEGGIO_ORDER, MAJOR_ARPEGGIOS, (root) => `Arpegio de ${root} mayor`),
  ...build('arpegio-menor', [9, 2, 4], MINOR_ARPEGGIOS, (root) => `Arpegio de ${root} menor`),
];

export function findScale(id: string): Scale {
  return SCALES.find((scale) => scale.id === id) ?? SCALES[0];
}

/**
 * Nota de inicio en el teclado: la derecha cerca del Do central y la izquierda una octava abajo.
 * De La♭ en adelante empieza abajo del Do central, para que la escala no se salga de la zona cómoda.
 */
export function scaleStart(scale: Scale, hand: ScaleHand): number {
  const right = scale.root <= 7 ? 60 + scale.root : 48 + scale.root;
  return hand === 'der' ? right : right - 12;
}

/** Las notas de subida, cada una con su dedo. */
export function scaleUp(scale: Scale, hand: ScaleHand): ScaleNote[] {
  const start = scaleStart(scale, hand);
  return STEPS[scale.kind].map((step, i) => ({ midi: start + step, finger: scale.fingers[hand][i] }));
}

/** La escala completa como se practica: sube, y baja con los mismos dedos sin repetir la nota de arriba. */
export function scaleSequence(scale: Scale, hand: ScaleHand): ScaleNote[] {
  const up = scaleUp(scale, hand);
  return [...up, ...up.slice(0, -1).reverse()];
}

export type ScaleRun = {
  notes: ScaleNote[];
  /** Cuál nota sigue; igual a `notes.length` cuando terminó. */
  index: number;
  errors: number;
  /** La tecla equivocada más reciente, hasta que se toca la correcta. */
  wrong: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  /** Cuándo se tocó cada nota correcta, para compararla con el metrónomo. */
  times: number[];
};

export function createScaleRun(notes: ScaleNote[]): ScaleRun {
  return { notes, index: 0, errors: 0, wrong: null, startedAt: null, finishedAt: null, times: [] };
}

/** Una tecla tocada: si es la que sigue, avanza; si no, cuenta un error y se queda esperando. El reloj arranca con la primera nota correcta. */
export function scaleNoteOn(run: ScaleRun, midi: number, t: number): ScaleRun {
  if (run.finishedAt !== null) return run;
  if (midi !== run.notes[run.index].midi) return { ...run, errors: run.errors + 1, wrong: midi };
  const index = run.index + 1;
  return {
    ...run,
    index,
    wrong: null,
    startedAt: run.startedAt ?? t,
    times: [...run.times, t],
    finishedAt: index === run.notes.length ? t : null,
  };
}

export type ScaleResult = { precision: number; errors: number; clean: boolean; ms: number };

/** Resultado de una escala terminada: precisión (notas entre notas más errores), si salió limpia y cuánto tardó. */
export function scaleResult(run: ScaleRun): ScaleResult | null {
  if (run.finishedAt === null || run.startedAt === null) return null;
  return {
    precision: run.notes.length / (run.notes.length + run.errors),
    errors: run.errors,
    clean: run.errors === 0,
    ms: run.finishedAt - run.startedAt,
  };
}

/**
 * Con el metrónomo encendido: cuántas notas cayeron con el pulso. `beatAt` es cualquier pulso que ya sonó,
 * `periodMs` lo que dura un pulso, y las ventanas son las de la exigencia elegida (src/practice/grader.ts).
 * Una nota por pulso: lo que se revisa es que la escala salga pareja.
 */
export function scalePulse(times: number[], beatAt: number, periodMs: number, windows: { onTime: number; late: number }): { onTime: number; total: number } {
  const onTime = times.filter((t) => judgePulse(gridOffset(t, beatAt, periodMs), windows, periodMs) === 'on-time').length;
  return { onTime, total: times.length };
}
