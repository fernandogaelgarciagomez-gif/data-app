// Operaciones del editor de corrección (docs/modulos/06-importar.md, paso 7). Cada una devuelve un modelo nuevo.
import { GRID, normalizeEvents, type ScoreEvent, type ScoreModel } from './model';

export type Hand = 'right' | 'left';
export type Selection = { hand: Hand; index: number };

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

function updateEvent(model: ScoreModel, selection: Selection, change: (event: ScoreEvent) => ScoreEvent | null): ScoreModel {
  const events = model[selection.hand].flatMap((event, index) => {
    if (index !== selection.index) return [event];
    const next = change(event);
    return next ? [next] : [];
  });
  return { ...model, [selection.hand]: events };
}

const clampMidi = (midi: number) => Math.min(108, Math.max(21, midi));

export function transpose(model: ScoreModel, selection: Selection, semitones: number): ScoreModel {
  return updateEvent(model, selection, (event) => ({ ...event, midis: event.midis.map((midi) => clampMidi(midi + semitones)) }));
}

/** Cambia la duración. Si choca con la nota siguiente, la empuja (y a las demás) hacia adelante. */
export function setDuration(model: ScoreModel, selection: Selection, duration: number): ScoreModel {
  const events = [...model[selection.hand]];
  const event = events[selection.index];
  if (!event) return model;
  const delta = duration - event.duration;
  const end = event.start + event.duration;
  const shifted = events.map((item, index) => {
    if (index === selection.index) return { ...item, duration };
    // Las notas que venían después se recorren lo mismo que creció o se encogió esta
    return item.start >= end - 1e-9 ? { ...item, start: Math.max(event.start + duration, item.start + delta) } : item;
  });
  return { ...model, [selection.hand]: shifted };
}

export function remove(model: ScoreModel, selection: Selection): ScoreModel {
  return updateEvent(model, selection, () => null);
}

export function replaceNotes(model: ScoreModel, selection: Selection, midis: number[]): ScoreModel {
  if (midis.length === 0) return model;
  return updateEvent(model, selection, (event) => ({ ...event, midis: [...new Set(midis)].sort((a, b) => a - b) }));
}

/** Agrega una nota igual justo después de la seleccionada y recorre las siguientes. Devuelve el modelo y la nueva selección. */
export function insertAfter(model: ScoreModel, selection: Selection): { model: ScoreModel; selection: Selection } {
  const events = model[selection.hand];
  const event = events[selection.index];
  if (!event) return { model, selection };
  const start = event.start + event.duration;
  const moved = events.map((item) => (item.start >= start - 1e-9 ? { ...item, start: item.start + event.duration } : item));
  const added = { start, duration: event.duration, midis: [...event.midis] };
  const list = [...moved.slice(0, selection.index + 1), added, ...moved.slice(selection.index + 1)];
  return { model: { ...model, [selection.hand]: list }, selection: { hand: selection.hand, index: selection.index + 1 } };
}

/** Agrega una nota al inicio de un compás vacío (o al final de lo que haya). */
export function insertInMeasure(model: ScoreModel, hand: Hand, measure: number, midi: number): { model: ScoreModel; selection: Selection } {
  const length = measureLength(model);
  const inside = eventsInMeasure(model, hand, measure).map((index) => model[hand][index]);
  const last = inside[inside.length - 1];
  const start = last ? last.start + last.duration : (measure - 1) * length;
  const duration = Math.max(GRID, Math.min(1, measure * length - start));
  const events = normalizeEvents([...model[hand], { start, duration, midis: [midi] }]);
  const index = events.findIndex((event) => Math.abs(event.start - start) < 1e-9);
  return { model: { ...model, [hand]: events }, selection: { hand, index } };
}

/** Pasa la nota a la otra mano. */
export function switchHand(model: ScoreModel, selection: Selection): { model: ScoreModel; selection: Selection } {
  const event = model[selection.hand][selection.index];
  if (!event) return { model, selection };
  const other: Hand = selection.hand === 'right' ? 'left' : 'right';
  const removed = remove(model, selection);
  const target = normalizeEvents([...removed[other], event]);
  const index = target.findIndex((item) => Math.abs(item.start - event.start) < 1e-9);
  return { model: { ...removed, [other]: target }, selection: { hand: other, index } };
}
