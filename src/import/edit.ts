// Operaciones del editor de corrección (docs/modulos/06-importar.md, paso 7). Cada una devuelve un modelo nuevo.
// Ninguna recorre las notas que siguen: eso desfasaba una mano de la otra desde ahí hasta el final.
import { GRID, normalizeEvents, quantize, type ScoreEvent, type ScoreModel } from './model';

export type Hand = 'right' | 'left';
/** Una nota o acorde. Con `midi`, solo esa nota del acorde. */
export type Selection = { hand: Hand; index: number; midi?: number };
export type Edited = { model: ScoreModel; selection: Selection };

export function measureLength(model: ScoreModel): number {
  return model.beats * (4 / model.beatType);
}

export function measureCount(model: ScoreModel): number {
  const end = Math.max(measureLength(model), ...[...model.right, ...model.left].map((event) => event.start + event.duration));
  return Math.max(1, Math.ceil(end / measureLength(model) - 1e-9));
}

/** Índices (en la mano) de los eventos que empiezan en un compás (1, 2, …). */
export function eventsInMeasure(model: ScoreModel, hand: Hand, measure: number): number[] {
  const length = measureLength(model);
  return model[hand]
    .map((event, index) => ({ event, index }))
    .filter(({ event }) => event.start >= (measure - 1) * length - 1e-9 && event.start < measure * length - 1e-9)
    .map(({ index }) => index);
}

const EPSILON = 1e-9;
const LOWEST = 21;
const HIGHEST = 108;
const clampMidi = (midi: number) => Math.min(HIGHEST, Math.max(LOWEST, midi));

function replaceEvent(model: ScoreModel, { hand, index }: Selection, next: ScoreEvent | null): ScoreModel {
  return { ...model, [hand]: model[hand].flatMap((event, i) => (i !== index ? [event] : next ? [next] : [])) };
}

/** Las notas elegidas: una del acorde o todas. */
export const selectedMidis = (model: ScoreModel, selection: Selection): number[] =>
  selection.midi !== undefined ? [selection.midi] : (model[selection.hand][selection.index]?.midis ?? []);

/** Pone notas en una mano: se unen al acorde que empiece ahí y se recorta lo que se encime. */
function place(model: ScoreModel, hand: Hand, event: ScoreEvent, single: boolean): Edited {
  const events = normalizeEvents([...model[hand], event]);
  const start = quantizeStart(events, event.start);
  const index = events.findIndex((item) => Math.abs(item.start - start) < EPSILON);
  return { model: { ...model, [hand]: events }, selection: { hand, index, ...(single && { midi: event.midis[0] }) } };
}

/** `normalizeEvents` pasa los tiempos a la rejilla: el evento quedó en el más cercano. */
const quantizeStart = (events: ScoreEvent[], start: number) =>
  events.reduce((best, item) => (Math.abs(item.start - start) < Math.abs(best - start) ? item.start : best), Infinity);

/** Quita del modelo las notas elegidas y las devuelve como un evento suelto. */
function lift(model: ScoreModel, selection: Selection): { rest: ScoreModel; event: ScoreEvent } | null {
  const event = model[selection.hand][selection.index];
  if (!event) return null;
  const midis = selectedMidis(model, selection);
  const left = event.midis.filter((midi) => !midis.includes(midi));
  return { rest: replaceEvent(model, selection, left.length > 0 ? { ...event, midis: left } : null), event: { ...event, midis } };
}

/** Sube o baja las notas elegidas. Una sola nota brinca las que ya están en su acorde, para no encimarse con ellas. */
export function transpose(model: ScoreModel, selection: Selection, semitones: number): Edited {
  const event = model[selection.hand][selection.index];
  if (!event || semitones === 0) return { model, selection };
  if (selection.midi === undefined) {
    if (event.midis.some((midi) => clampMidi(midi + semitones) !== midi + semitones)) return { model, selection };
    return { model: replaceEvent(model, selection, { ...event, midis: event.midis.map((midi) => midi + semitones) }), selection };
  }
  let midi = selection.midi + semitones;
  while (event.midis.includes(midi)) midi += Math.sign(semitones);
  return setPitch(model, selection, midi);
}

/** Cambia una sola nota por otra. Si esa ya está en el acorde, no hace nada. */
export function setPitch(model: ScoreModel, selection: Selection, midi: number): Edited {
  const event = model[selection.hand][selection.index];
  if (!event || selection.midi === undefined || event.midis.includes(midi) || clampMidi(midi) !== midi) return { model, selection };
  const midis = event.midis.map((item) => (item === selection.midi ? midi : item)).sort((a, b) => a - b);
  return { model: replaceEvent(model, selection, { ...event, midis }), selection: { ...selection, midi } };
}

/** Mueve las notas elegidas a otro tiempo. */
export function moveTo(model: ScoreModel, selection: Selection, start: number): Edited {
  const lifted = lift(model, selection);
  const at = Math.max(0, start);
  if (!lifted || Math.abs(at - lifted.event.start) < EPSILON) return { model, selection };
  return place(lifted.rest, selection.hand, { ...lifted.event, start: at }, selection.midi !== undefined);
}

/** Lo más que puede durar una nota sin encimarse con la que sigue en su mano; Infinity si es la última. */
export function roomFor(model: ScoreModel, selection: Selection): number {
  const events = model[selection.hand];
  const event = events[selection.index];
  if (!event) return 0;
  return Math.min(...events.filter((item) => item.start > event.start + EPSILON).map((item) => item.start)) - event.start;
}

/** Cambia la duración, hasta donde empieza la nota que sigue. El hueco que deje se escribe como silencio. */
export function setDuration(model: ScoreModel, selection: Selection, duration: number): ScoreModel {
  const event = model[selection.hand][selection.index];
  if (!event) return model;
  const next = Math.max(GRID, Math.min(duration, roomFor(model, selection)));
  return Math.abs(next - event.duration) < EPSILON ? model : replaceEvent(model, selection, { ...event, duration: next });
}

export function remove(model: ScoreModel, selection: Selection): ScoreModel {
  return lift(model, selection)?.rest ?? model;
}

/** Lo que se toca en el piano reemplaza la nota elegida, o el acorde completo. */
export function replaceNotes(model: ScoreModel, selection: Selection, midis: number[]): Edited {
  const event = model[selection.hand][selection.index];
  if (!event || midis.length === 0) return { model, selection };
  const kept = selection.midi === undefined ? [] : event.midis.filter((midi) => midi !== selection.midi);
  const next = { ...event, midis: [...new Set([...kept, ...midis])].sort((a, b) => a - b) };
  return { model: replaceEvent(model, selection, next), selection: { ...selection, ...(selection.midi !== undefined && { midi: midis[0] }) } };
}

/** Agrega una nota en un tiempo: dura hasta la que sigue, `duration` como mucho. */
export function addNote(model: ScoreModel, hand: Hand, start: number, midi: number, duration = 1): Edited {
  const same = model[hand].find((event) => Math.abs(event.start - start) < EPSILON);
  const next = Math.min(...model[hand].filter((event) => event.start > start + EPSILON).map((event) => event.start));
  return place(model, hand, { start, duration: same?.duration ?? Math.max(GRID, Math.min(duration, next - start)), midis: [clampMidi(midi)] }, true);
}

/** Agrega una nota igual justo después. Si no hay hueco, la elegida se parte en dos; si es muy corta, no cambia nada. */
export function insertAfter(model: ScoreModel, selection: Selection): Edited {
  const event = model[selection.hand][selection.index];
  if (!event) return { model, selection };
  const gap = roomFor(model, selection) - event.duration;
  const half = quantize(event.duration / 2);
  const [kept, added] = gap >= GRID - EPSILON ? [event.duration, Math.min(gap, event.duration)] : [half, event.duration - half];
  if (kept < GRID - EPSILON || added < GRID - EPSILON) return { model, selection };
  const events = model[selection.hand].flatMap((item, i) =>
    i === selection.index ? [{ ...item, duration: kept }, { start: item.start + kept, duration: added, midis: [...item.midis] }] : [item],
  );
  return { model: { ...model, [selection.hand]: events }, selection: { ...selection, index: selection.index + 1 } };
}

/** Agrega una nota al final de lo que haya en un compás; si está lleno, parte la última. */
export function insertInMeasure(model: ScoreModel, hand: Hand, measure: number, midi: number): Edited {
  const length = measureLength(model);
  const last = eventsInMeasure(model, hand, measure).at(-1);
  const event = last === undefined ? undefined : model[hand][last];
  const start = event ? event.start + event.duration : (measure - 1) * length;
  if (event && last !== undefined && start > measure * length - GRID + EPSILON) return insertAfter(model, { hand, index: last });
  const added = addNote(model, hand, start, midi, Math.min(1, measure * length - start));
  return { model: added.model, selection: { hand, index: added.selection.index } };
}

/** Pasa las notas elegidas a la otra mano. */
export function switchHand(model: ScoreModel, selection: Selection): Edited {
  const lifted = lift(model, selection);
  if (!lifted) return { model, selection };
  return place(lifted.rest, selection.hand === 'right' ? 'left' : 'right', lifted.event, selection.midi !== undefined);
}

/** Qué mano toca una nota nueva: la que anda más cerca en ese momento o, si no hay nada cerca, según el Do central. */
export function handFor(model: ScoreModel, start: number, midi: number): Hand {
  const length = measureLength(model);
  const distance = (hand: Hand) =>
    Math.min(...model[hand].filter((event) => Math.abs(event.start - start) <= length).flatMap((event) => event.midis.map((item) => Math.abs(item - midi))));
  const right = distance('right');
  const left = distance('left');
  if (right === left || (left === Infinity && midi < 60) || (right === Infinity && midi >= 60)) return midi >= 60 ? 'right' : 'left';
  return right < left ? 'right' : 'left';
}
