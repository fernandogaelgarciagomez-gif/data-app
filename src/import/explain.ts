// Explicación automática de una partitura (docs/modulos/06-importar.md): tonalidad, compás, tempo, rango,
// posición de la mano, acordes probables, símbolos y dificultad. Sin pantalla, para poder probarla.
import { noteName, type Naming } from '../music/notes';
import type { ExpectedNote, ParsedScore } from '../score/timeline';

export type ScoreInfo = { title: string; composer: string; tempo: number | null; fifths: number; mode: 'major' | 'minor' };

const text = (doc: Document, selector: string) => doc.querySelector(selector)?.textContent?.trim() ?? '';

function parseXml(xml: string): Document {
  const doc = new DOMParser().parseFromString(xml.replace(/^\uFEFF/, ''), 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('El archivo no es un MusicXML válido.');
  return doc;
}

/** Título, autor, tempo y armadura escritos en el MusicXML. */
export function scoreInfo(xml: string): ScoreInfo {
  const doc = parseXml(xml);
  const tempoText = doc.querySelector('sound[tempo]')?.getAttribute('tempo') ?? text(doc, 'metronome per-minute');
  const tempo = Number.parseFloat(tempoText);
  return {
    title: text(doc, 'work-title') || text(doc, 'movement-title') || text(doc, 'credit-words'),
    composer: text(doc, 'creator[type="composer"]'),
    tempo: Number.isFinite(tempo) && tempo > 0 ? Math.round(tempo) : null,
    fifths: Number.parseInt(text(doc, 'key fifths'), 10) || 0,
    mode: text(doc, 'key mode') === 'minor' ? 'minor' : 'major',
  };
}

const MAJOR_KEYS = ['Do♭', 'Sol♭', 'Re♭', 'La♭', 'Mi♭', 'Si♭', 'Fa', 'Do', 'Sol', 'Re', 'La', 'Mi', 'Si', 'Fa♯', 'Do♯'];
const MINOR_KEYS = ['La♭', 'Mi♭', 'Si♭', 'Fa', 'Do', 'Sol', 'Re', 'La', 'Mi', 'Si', 'Fa♯', 'Do♯', 'Sol♯', 'Re♯', 'La♯'];
const SHARP_ORDER = ['Fa', 'Do', 'Sol', 'Re', 'La', 'Mi', 'Si'];
const FLAT_ORDER = ['Si', 'Mi', 'La', 'Re', 'Sol', 'Do', 'Fa'];

export function keyText(fifths: number, mode: 'major' | 'minor'): string {
  const index = Math.max(-7, Math.min(7, fifths)) + 7;
  const name = `${(mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS)[index]} ${mode === 'minor' ? 'menor' : 'mayor'}`;
  if (fifths === 0) return `Está en ${name}: no tiene sostenidos ni bemoles en la armadura.`;
  const altered = fifths > 0 ? SHARP_ORDER.slice(0, fifths).map((note) => `${note}♯`) : FLAT_ORDER.slice(0, -fifths).map((note) => `${note}♭`);
  const list = altered.length === 1 ? altered[0] : `${altered.slice(0, -1).join(', ')} y ${altered[altered.length - 1]}`;
  return `Está en ${name}: ${altered.length === 1 ? 'se toca' : 'se tocan'} ${list} en toda la pieza.`;
}

export function meterText(beats: number, beatType: number): string {
  const key = `${beats}/${beatType}`;
  const known: Record<string, string> = {
    '2/4': '2/4: dos tiempos por compás; se cuenta 1, 2, como una marcha.',
    '3/4': '3/4: tres tiempos por compás; se cuenta 1, 2, 3, como un vals.',
    '4/4': '4/4: cuatro tiempos por compás; se cuenta 1, 2, 3, 4.',
    '6/8': '6/8: seis corcheas en dos grupos de tres; se siente en dos: 1 2 3, 4 5 6.',
  };
  return known[key] ?? `${key}: ${beats} tiempos por compás.`;
}

export function tempoText(bpm: number): string {
  const word = bpm <= 60 ? 'Lento' : bpm <= 76 ? 'Adagio' : bpm <= 108 ? 'Andante' : bpm <= 120 ? 'Moderato' : bpm <= 168 ? 'Allegro' : 'Presto';
  return `${bpm} pulsos por minuto: más o menos ${word}.`;
}

const NATURAL = new Set([0, 2, 4, 5, 7, 9, 11]);
const whiteIndex = (midi: number) => {
  let count = 0;
  for (let m = 0; m < midi; m++) if (NATURAL.has(m % 12)) count++;
  return count;
};

/** Rango de una mano y si cabe en una posición de cinco dedos. */
export function handPosition(notes: ExpectedNote[], hand: 'right' | 'left', naming: Naming): string | null {
  const midis = notes.filter((note) => note.hand === hand).map((note) => note.midi);
  if (midis.length === 0) return null;
  const low = Math.min(...midis);
  const high = Math.max(...midis);
  const span = whiteIndex(high) - whiteIndex(low) + 1;
  const who = hand === 'right' ? 'Mano derecha' : 'Mano izquierda';
  const range = `de ${noteName(low, naming)} a ${noteName(high, naming)}`;
  if (span <= 5) {
    const anchor = hand === 'right' ? `pulgar en ${noteName(low, naming)}` : `meñique en ${noteName(low, naming)}`;
    return `${who}: ${range}. Cabe en una posición de cinco dedos, con el ${anchor}.`;
  }
  return `${who}: ${range}. No cabe en cinco dedos: la mano tendrá que moverse o pasar el pulgar.`;
}

const PC_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const CHORDS: { suffix: string; intervals: number[] }[] = [
  { suffix: '7', intervals: [0, 4, 7, 10] },
  { suffix: 'maj7', intervals: [0, 4, 7, 11] },
  { suffix: 'm7', intervals: [0, 3, 7, 10] },
  { suffix: '', intervals: [0, 4, 7] },
  { suffix: 'm', intervals: [0, 3, 7] },
  { suffix: 'dim', intervals: [0, 3, 6] },
  { suffix: 'aug', intervals: [0, 4, 8] },
];

/**
 * Acorde probable de un grupo de notas, en cifrado americano: el que cubre más notas, prefiriendo el bajo como raíz.
 * null si no hay suficientes notas para decirlo.
 */
export function detectChord(midis: number[]): string | null {
  const pcs = [...new Set(midis.map((midi) => midi % 12))];
  if (pcs.length < 3) return null;
  const bass = Math.min(...midis) % 12;
  let best: { name: string; score: number } | null = null;
  for (const root of pcs) {
    for (const chord of CHORDS) {
      const tones = chord.intervals.map((interval) => (root + interval) % 12);
      if (!tones.every((tone) => pcs.includes(tone)) && !(chord.intervals.length === 3 && tones.filter((tone) => pcs.includes(tone)).length === 3)) continue;
      const covered = pcs.filter((pc) => tones.includes(pc)).length;
      const extra = pcs.length - covered;
      const score = covered * 2 - extra * 2 + (root === bass ? 1 : 0) + chord.intervals.length * 0.1;
      if (!best || score > best.score) best = { name: `${PC_NAMES[root]}${chord.suffix}`, score };
    }
  }
  return best && best.score >= 5 ? best.name : null;
}

/** Acorde probable por compás (con las notas de las dos manos). */
export function chordsByMeasure(parsed: ParsedScore): { measure: number; chord: string | null }[] {
  // Con repeticiones, un compás aparece varias veces en la línea de tiempo: se explica una sola vez
  const numbers = [...new Set(parsed.measures.map((measure) => measure.number))].sort((a, b) => a - b);
  return numbers.map((number) => ({
    measure: number,
    chord: detectChord(parsed.notes.filter((note) => note.measure === number).map((note) => note.midi)),
  }));
}

const SYMBOLS: { selector: string; name: string; meaning: string }[] = [
  { selector: 'tied, tie', name: 'Ligadura de valor', meaning: 'une dos notas iguales: se toca una vez y dura las dos.' },
  { selector: 'slur', name: 'Ligadura de expresión', meaning: 'toca esas notas ligadas, sin cortar el sonido (legato).' },
  { selector: 'staccato', name: 'Staccato', meaning: 'el punto sobre la nota pide tocarla corta, separada.' },
  { selector: 'accent', name: 'Acento', meaning: 'esa nota va más fuerte que las demás.' },
  { selector: 'fermata', name: 'Calderón', meaning: 'alarga esa nota más de lo que dice su figura.' },
  { selector: 'dynamics', name: 'Matices', meaning: 'p es suave, mf es medio fuerte y f es fuerte.' },
  { selector: 'wedge', name: 'Crescendo o diminuendo', meaning: 'el sonido crece o se apaga poco a poco.' },
  { selector: 'repeat', name: 'Barra de repetición', meaning: 'los dos puntos indican que ese tramo se toca dos veces.' },
  { selector: 'ending', name: 'Casillas', meaning: 'la primera vez se toca la casilla 1 y en la repetición la 2.' },
  { selector: 'fingering', name: 'Digitación', meaning: 'los números sobre las notas dicen qué dedo usar: 1 es el pulgar.' },
];

/** Símbolos que aparecen en la partitura, con su explicación. */
export function symbolsIn(xml: string): { name: string; meaning: string }[] {
  const doc = parseXml(xml);
  return SYMBOLS.filter((symbol) => doc.querySelector(symbol.selector)).map(({ name, meaning }) => ({ name, meaning }));
}

/** Dificultad estimada de 1 a 5, por rango, velocidad, acordes, alteraciones y manos. */
export function difficulty(parsed: ParsedScore, tempo: number, fifths: number): number {
  const notes = parsed.notes;
  if (notes.length === 0) return 1;
  const range = Math.max(...notes.map((note) => note.midi)) - Math.min(...notes.map((note) => note.midi));
  const shortest = Math.min(...notes.map((note) => note.durationBeats));
  const notesPerSecond = shortest > 0 ? tempo / 60 / shortest : 0;
  // Acordes de una misma mano (las dos manos juntas no cuentan como acorde)
  const together = new Map<string, number>();
  for (const note of notes) together.set(`${note.hand}:${note.startBeats}`, (together.get(`${note.hand}:${note.startBeats}`) ?? 0) + 1);
  const chordShare = notes.filter((note) => (together.get(`${note.hand}:${note.startBeats}`) ?? 0) > 1).length / notes.length;
  const blackShare = notes.filter((note) => !NATURAL.has(note.midi % 12)).length / notes.length;
  const bothHands = new Set(notes.map((note) => note.hand)).size > 1;
  let points = 0;
  points += range > 24 ? 2 : range > 12 ? 1 : 0;
  points += notesPerSecond > 4 ? 2 : notesPerSecond > 2 ? 1 : 0;
  points += chordShare > 0.3 ? 1 : 0;
  points += blackShare > 0.2 || Math.abs(fifths) > 2 ? 1 : 0;
  points += bothHands ? 1 : 0;
  return Math.max(1, Math.min(5, 1 + Math.round(points * 0.6)));
}

export type Explanation = {
  key: string;
  meter: string;
  tempo: string | null;
  hands: string[];
  chords: { measure: number; chord: string | null }[];
  symbols: { name: string; meaning: string }[];
  level: number;
};

export function explainScore(xml: string, parsed: ParsedScore, naming: Naming, fallbackTempo?: number): Explanation {
  const info = scoreInfo(xml);
  const tempo = info.tempo ?? fallbackTempo ?? null;
  return {
    key: keyText(info.fifths, info.mode),
    meter: meterText(parsed.timeSignature.beats, parsed.timeSignature.beatType),
    tempo: tempo ? tempoText(tempo) : null,
    hands: [handPosition(parsed.notes, 'right', naming), handPosition(parsed.notes, 'left', naming)].filter((line): line is string => line !== null),
    chords: chordsByMeasure(parsed),
    symbols: symbolsIn(xml),
    level: difficulty(parsed, tempo ?? 80, info.fifths),
  };
}
