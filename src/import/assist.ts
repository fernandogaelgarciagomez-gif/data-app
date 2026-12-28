// Ayudas del editor de corrección (docs/modulos/06-importar.md, "Ayudas al corregir"): pasajes que se repiten y notas
// dudosas. Son reglas, no adivinan: nada cambia sin que el alumno lo acepte.
import { eventsInMeasure, measureCount, measureLength, moveTo, remove, setDuration, setPitch, type Hand } from './edit';
import { GRID, normalizeEvents, type ScoreEvent, type ScoreModel } from './model';

const HANDS: Hand[] = ['right', 'left'];
/** Con menos notas, que dos compases sean iguales es casualidad (una redonda sola, por ejemplo). */
const MIN_NOTES = 3;
const EPSILON = 1e-6;

const round = (value: number) => Math.round(value * 1000) / 1000;

/** Las notas de un compás en una mano, como «tiempo:nota», sin las duraciones. */
function notesIn(model: ScoreModel, hand: Hand, measure: number): string[] {
  const from = (measure - 1) * measureLength(model);
  return eventsInMeasure(model, hand, measure).flatMap((index) => model[hand][index].midis.map((midi) => `${round(model[hand][index].start - from)}:${midi}`));
}

/** Igual que `notesIn`, con la duración: para saber si algo cambió. */
function fullSignature(model: ScoreModel, hand: Hand, measure: number): string {
  const from = (measure - 1) * measureLength(model);
  return eventsInMeasure(model, hand, measure)
    .map((index) => model[hand][index])
    .map((event) => `${round(event.start - from)}:${event.midis.join('+')}:${round(event.duration)}`)
    .join(' ');
}

export type Passage = { hand: Hand; measure: number };

/** El único compás de una mano que cambió, o null si no cambió ninguno o cambiaron varios. */
export function changedPassage(before: ScoreModel, after: ScoreModel): Passage | null {
  if (before.beats !== after.beats || before.beatType !== after.beatType) return null;
  const found: Passage[] = [];
  const count = Math.max(measureCount(before), measureCount(after));
  for (const hand of HANDS) {
    if (before[hand] === after[hand]) continue;
    for (let measure = 1; measure <= count; measure++) {
      if (fullSignature(before, hand, measure) !== fullSignature(after, hand, measure)) found.push({ hand, measure });
      if (found.length > 1) return null;
    }
  }
  return found[0] ?? null;
}

/** Los otros compases de esa mano con las mismas notas en los mismos tiempos. */
export function sameMeasures(model: ScoreModel, { hand, measure }: Passage): number[] {
  const notes = notesIn(model, hand, measure);
  if (notes.length < MIN_NOTES) return [];
  const wanted = notes.join(' ');
  return Array.from({ length: measureCount(model) }, (_, i) => i + 1).filter((other) => other !== measure && notesIn(model, hand, other).join(' ') === wanted);
}

/** Copia un compás de una mano en otros. */
export function copyMeasure(model: ScoreModel, { hand, measure }: Passage, to: number[]): ScoreModel {
  const length = measureLength(model);
  const source = eventsInMeasure(model, hand, measure).map((index) => model[hand][index]);
  const targets = new Set(to);
  const kept = model[hand].filter((event) => !targets.has(Math.floor(event.start / length + EPSILON) + 1));
  const copies = to.flatMap((target) => source.map((event): ScoreEvent => ({ ...event, start: event.start + (target - measure) * length, midis: [...event.midis] })));
  return { ...model, [hand]: normalizeEvents([...kept, ...copies]) };
}

export type DoubtKind = 'distinta' | 'tonalidad' | 'corta';
export type Doubt = Passage & {
  /** Para recordar las que el alumno ya dio por buenas. */
  id: string;
  kind: DoubtKind;
  /** La nota dudosa; null si lo que falta es una nota. */
  note: { start: number; midi: number } | null;
  /** La nota que iría en su lugar, si se sabe. */
  suggested: number | null;
  /** Qué haría el arreglo; null si hay que decidir a oído. */
  fix: { action: 'cambiar' | 'mover' | 'borrar' | 'agregar' | 'alargar'; model: ScoreModel } | null;
};

const parse = (note: string) => {
  const [start, midi] = note.split(':').map(Number);
  return { start, midi };
};

/** Un compás casi igual a otro que se repite: difieren en una sola nota. */
function oddMeasures(model: ScoreModel): Doubt[] {
  const length = measureLength(model);
  const doubts: Doubt[] = [];
  for (const hand of HANDS) {
    const groups = new Map<string, { notes: string[]; measures: number[] }>();
    for (let measure = 1; measure <= measureCount(model); measure++) {
      const notes = notesIn(model, hand, measure);
      if (notes.length < MIN_NOTES) continue;
      const group = groups.get(notes.join(' '));
      if (group) group.measures.push(measure);
      else groups.set(notes.join(' '), { notes, measures: [measure] });
    }
    const common = [...groups.values()].filter((group) => group.measures.length >= 2).sort((a, b) => b.measures.length - a.measures.length);
    for (const { notes, measures } of groups.values()) {
      if (measures.length !== 1) continue;
      const measure = measures[0];
      const from = (measure - 1) * length;
      for (const other of common) {
        const extra = notes.filter((note) => !other.notes.includes(note)).map(parse);
        const missing = other.notes.filter((note) => !notes.includes(note)).map(parse);
        if (extra.length > 1 || missing.length > 1) continue;
        const [bad] = extra;
        const [good] = missing;
        // Cambiar una nota y su tiempo a la vez ya es otra melodía; y lejos de la original, casi siempre es a propósito
        if (bad && good && bad.start !== good.start && bad.midi !== good.midi) continue;
        if (bad && good && Math.abs(bad.midi - good.midi) > 2 && Math.abs(bad.midi - good.midi) !== 12) continue;
        doubts.push({
          id: `distinta:${hand}:${measure}:${notes.join(' ')}`,
          kind: 'distinta',
          hand,
          measure,
          note: bad ? { start: from + bad.start, midi: bad.midi } : null,
          suggested: good?.midi ?? null,
          fix: { action: bad && good ? (bad.midi === good.midi ? 'mover' : 'cambiar') : bad ? 'borrar' : 'agregar', model: applyNote(model, hand, from, bad, good) },
        });
        break;
      }
    }
  }
  return doubts;
}

type Spot = { start: number; midi: number };
function applyNote(model: ScoreModel, hand: Hand, from: number, bad?: Spot, good?: Spot): ScoreModel {
  if (bad) {
    const index = model[hand].findIndex((event) => Math.abs(event.start - from - bad.start) < 1e-3);
    const selection = { hand, index, midi: bad.midi };
    if (!good) return remove(model, selection);
    return bad.midi === good.midi ? moveTo(model, selection, from + good.start).model : setPitch(model, selection, good.midi).model;
  }
  if (!good) return model;
  const next = Math.min(...model[hand].filter((event) => event.start > from + good.start + 1e-3).map((event) => event.start));
  return { ...model, [hand]: normalizeEvents([...model[hand], { start: from + good.start, duration: Math.min(1, next - from - good.start), midis: [good.midi] }]) };
}

/** Las notas de la armadura; en su menor también valen la sexta y la séptima subidas (Fa♯ y Sol♯ en La menor). */
function scaleOf(fifths: number): { scale: Set<number>; allowed: Set<number> } {
  const tonic = (((fifths * 7) % 12) + 12) % 12;
  const scale = new Set([0, 2, 4, 5, 7, 9, 11].map((step) => (tonic + step) % 12));
  return { scale, allowed: new Set([...scale, (tonic + 6) % 12, (tonic + 8) % 12]) };
}

/** Una alteración que aparece a lo más tantas veces en la canción es rara: si se repite, es parte de la música. */
const RARE_TIMES = 1;
/** Con muy pocas notas no se sabe qué es raro. */
const MIN_SONG_NOTES = 24;

function outOfKey(model: ScoreModel): Doubt[] {
  const { scale, allowed } = scaleOf(model.fifths);
  const all = HANDS.flatMap((hand) => model[hand].flatMap((event, index) => event.midis.map((midi) => ({ hand, index, midi, event }))));
  if (all.length < MIN_SONG_NOTES) return [];
  const times = new Map<number, number>();
  for (const { midi } of all) times.set(midi % 12, (times.get(midi % 12) ?? 0) + 1);
  // Con muchas alteraciones distintas, la armadura no dice gran cosa
  if ([...times.keys()].filter((pc) => !allowed.has(pc)).length > 2) return [];
  const length = measureLength(model);
  return all
    .filter(({ midi }) => !allowed.has(midi % 12) && (times.get(midi % 12) ?? 0) <= RARE_TIMES)
    .flatMap(({ hand, index, midi, event }) => {
      const melody = model[hand];
      const before = melody[index - 1]?.midis ?? [];
      const after = melody[index + 1]?.midis ?? [];
      // Do–Do♯–Re es un paso cromático: está bien escrito
      if ([before, after].some((midis) => midis.includes(midi - 1)) && [before, after].some((midis) => midis.includes(midi + 1))) return [];
      const measure = Math.floor(event.start / length + EPSILON) + 1;
      const near = HANDS.flatMap((side) => eventsInMeasure(model, side, measure).flatMap((i) => model[side][i].midis));
      const options = [midi - 1, midi + 1].filter((option) => scale.has(option % 12) && !event.midis.includes(option));
      const votes = options.map((option) => near.filter((item) => item % 12 === option % 12).length);
      const best = options.length === 1 ? 0 : votes[0] === votes[1] ? -1 : votes[0] > votes[1] ? 0 : 1;
      const suggested = options[best] ?? null;
      return [
        {
          id: `tonalidad:${hand}:${round(event.start)}:${midi}`,
          kind: 'tonalidad' as const,
          hand,
          measure,
          note: { start: event.start, midi },
          suggested,
          fix: suggested === null ? null : { action: 'cambiar' as const, model: setPitch(model, { hand, index, midi }, suggested).model },
        },
      ];
    });
}

/** Más notas cortas que esta parte, y es el ritmo de la canción. */
const RARE_SHARE = 0.03;

function tooShort(model: ScoreModel): Doubt[] {
  const length = measureLength(model);
  return HANDS.flatMap((hand) => {
    const events = model[hand];
    const short = events.map((event, index) => ({ event, index })).filter(({ event }) => event.duration <= GRID + EPSILON);
    if (short.length === 0 || short.length > Math.max(1, events.length * RARE_SHARE)) return [];
    return short.flatMap(({ event, index }) => {
      const next = events[index + 1];
      const end = event.start + event.duration;
      const gap = next ? next.start - end : 0;
      // Después de una figura con puntillo, la semicorchea completa el tiempo: es un ritmo de verdad
      const previous = events[index - 1];
      const completes = Math.abs(end - Math.round(end)) < EPSILON && previous && Math.abs(previous.start + previous.duration - event.start) < EPSILON;
      if (completes || event.midis.length > 1) return [];
      const longer = gap >= GRID - EPSILON;
      return [
        {
          id: `corta:${hand}:${round(event.start)}:${event.midis[0]}`,
          kind: 'corta' as const,
          hand,
          measure: Math.floor(event.start / length + EPSILON) + 1,
          note: { start: event.start, midi: event.midis[0] },
          suggested: null,
          fix: longer
            ? { action: 'alargar' as const, model: setDuration(model, { hand, index }, Math.min(1, event.duration + gap)) }
            : { action: 'borrar' as const, model: remove(model, { hand, index }) },
        },
      ];
    });
  });
}

/** Lo que conviene revisar, en el orden de la canción; una duda por nota. */
export function findDoubts(model: ScoreModel): Doubt[] {
  const seen = new Set<string>();
  return [...oddMeasures(model), ...outOfKey(model), ...tooShort(model)]
    .filter((doubt) => {
      const key = `${doubt.hand}:${doubt.note ? `${round(doubt.note.start)}:${doubt.note.midi}` : `m${doubt.measure}`}`;
      return !seen.has(key) && seen.add(key);
    })
    .sort((a, b) => a.measure - b.measure || (a.note?.start ?? 0) - (b.note?.start ?? 0));
}
