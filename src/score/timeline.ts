// Convierte un MusicXML en la línea de tiempo de notas esperadas (docs/03-arquitectura.md, "Formato interno").
// Los tiempos se miden en negras: 1 beat = 1 negra.
import { UserError } from '../errors';


export type Hand = 'right' | 'left';

export type ExpectedNote = {
  id: string;
  midi: number;
  startBeats: number;
  durationBeats: number;
  hand: Hand;
  finger?: number;
  measure: number;
  /** Notas que empiezan al mismo tiempo comparten chordId. */
  chordId?: string;
};

export type Measure = {
  number: number;
  startBeats: number;
  /** Duración del compás en negras. */
  beats: number;
};

export type ParsedScore = {
  notes: ExpectedNote[];
  /** Compases de la primera parte (todas las partes comparten compases). */
  measures: Measure[];
  /** Fracción de compás del inicio; 4/4 si el archivo no la trae. */
  timeSignature: { beats: number; beatType: number };
};

const STEP_TO_PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const text = (parent: Element, selector: string) => parent.querySelector(selector)?.textContent?.trim() ?? null;
const number = (parent: Element, selector: string, fallback: number) => {
  const value = Number(text(parent, selector));
  return Number.isFinite(value) && text(parent, selector) !== null ? value : fallback;
};

function pitchToMidi(pitch: Element): number | null {
  const step = text(pitch, 'step');
  if (!step || !(step in STEP_TO_PITCH)) return null;
  const octave = number(pitch, 'octave', 4);
  const alter = Math.round(number(pitch, 'alter', 0));
  return (octave + 1) * 12 + STEP_TO_PITCH[step] + alter;
}

/**
 * Orden en que suenan los compases (índices desde 0): una barra de repetición hacia atrás regresa una vez
 * a la última barra hacia adelante, o al principio. Las casillas de primera y segunda vez todavía no se leen.
 */
export function playbackOrder(measures: Element[]): number[] {
  const repeat = (measure: Element, direction: 'forward' | 'backward') => measure.querySelector(`barline repeat[direction="${direction}"]`) !== null;
  const order: number[] = [];
  const jumped = new Set<number>();
  let lastForward = 0;
  let index = 0;
  while (index < measures.length) {
    if (repeat(measures[index], 'forward')) lastForward = index;
    order.push(index);
    if (repeat(measures[index], 'backward') && !jumped.has(index)) {
      jumped.add(index);
      index = lastForward;
      continue;
    }
    index++;
  }
  return order;
}

/** Lee un MusicXML (partwise) y devuelve las notas esperadas ordenadas por tiempo. */
export function parseTimeline(xml: string): ExpectedNote[] {
  return parseScore(xml).notes;
}

/** Lee un MusicXML (partwise): notas esperadas, compases y fracción de compás. */
export function parseScore(xml: string): ParsedScore {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new UserError('El archivo no es un MusicXML válido.');

  const notes: ExpectedNote[] = [];
  const measures: Measure[] = [];
  const timeElement = doc.querySelector('part measure attributes time');
  const timeSignature = {
    beats: timeElement ? number(timeElement, 'beats', 4) : 4,
    beatType: timeElement ? number(timeElement, 'beat-type', 4) : 4,
  };
  // Ligaduras de valor abiertas: la nota siguiente con la misma altura suma su duración a esta.
  const openTies = new Map<string, ExpectedNote>();

  const parts = [...doc.querySelectorAll('part')];
  const order = playbackOrder(parts[0] ? [...parts[0].querySelectorAll(':scope > measure')] : []);

  for (const [partIndex, part] of parts.entries()) {
    let divisions = 1;
    let measureStart = 0; // en divisiones, inicio del compás actual
    const partMeasures = [...part.querySelectorAll(':scope > measure')];

    // Los compases se recorren en el orden en que suenan (con las repeticiones desenrolladas)
    for (const index of order) {
      const measure = partMeasures[index];
      if (!measure) continue;
      const measureNumber = Number.parseInt(measure.getAttribute('number') ?? '', 10) || index + 1;
      let cursor = 0; // posición dentro del compás, en divisiones
      let longest = 0;
      let lastStart = 0;

      for (const child of measure.children) {
        if (child.tagName === 'attributes') {
          divisions = number(child, 'divisions', divisions);
        } else if (child.tagName === 'backup') {
          cursor -= number(child, 'duration', 0);
        } else if (child.tagName === 'forward') {
          cursor += number(child, 'duration', 0);
        } else if (child.tagName === 'note') {
          if (child.querySelector('grace')) continue; // las notas de adorno no se califican
          const duration = number(child, 'duration', 0);
          const isChord = child.querySelector('chord') !== null;
          const start = isChord ? lastStart : cursor;
          if (!isChord) {
            lastStart = cursor;
            cursor += duration;
          }
          longest = Math.max(longest, cursor);

          const pitch = child.querySelector('pitch');
          if (!pitch || child.querySelector('rest')) continue;
          const midi = pitchToMidi(pitch);
          if (midi === null) continue;

          const hand: Hand = text(child, 'staff') === '2' ? 'left' : 'right';
          const tieTypes = [...child.querySelectorAll('tie')].map((tie) => tie.getAttribute('type'));
          const tieKey = `${hand}:${midi}`;
          const startBeats = (measureStart + start) / divisions;
          const durationBeats = duration / divisions;

          if (tieTypes.includes('stop') && openTies.has(tieKey)) {
            const tied = openTies.get(tieKey)!;
            tied.durationBeats += durationBeats;
            if (!tieTypes.includes('start')) openTies.delete(tieKey);
            continue;
          }

          const fingerText = text(child, 'notations technical fingering');
          const note: ExpectedNote = {
            id: `${measureNumber}-${notes.length}`,
            midi,
            startBeats,
            durationBeats,
            hand,
            measure: measureNumber,
            ...(fingerText ? { finger: Number(fingerText) } : {}),
          };
          notes.push(note);
          if (tieTypes.includes('start')) openTies.set(tieKey, note);
        }
      }
      const length = Math.max(cursor, longest);
      if (partIndex === 0) measures.push({ number: measureNumber, startBeats: measureStart / divisions, beats: length / divisions });
      measureStart += length;
    }
  }

  notes.sort((a, b) => a.startBeats - b.startBeats || a.midi - b.midi);

  // Las notas que empiezan juntas forman un acorde.
  const byStart = new Map<number, ExpectedNote[]>();
  for (const note of notes) byStart.set(note.startBeats, [...(byStart.get(note.startBeats) ?? []), note]);
  for (const [start, group] of byStart) {
    if (group.length > 1) for (const note of group) note.chordId = `acorde-${start}`;
  }
  return { notes, measures, timeSignature };
}
