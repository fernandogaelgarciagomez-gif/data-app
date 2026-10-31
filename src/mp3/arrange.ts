// MP3 a piano (docs/modulos/07-mp3-a-piano.md): de las notas que escucha Basic Pitch a un arreglo para piano
// en tres niveles. Sin pantalla ni audio, para poder probarlo con notas inventadas.
import type { ScoreEvent, ScoreModel } from '../import/model';
import { notesToHands } from '../import/midi';

/** Una nota escuchada en el audio, en segundos. */
export type HeardNote = { start: number; duration: number; midi: number; amplitude: number };

export type SongKind = 'voz' | 'instrumental' | 'piano';
export type ArrangeLevel = 'facil' | 'medio' | 'completo';

// ---------- Limpieza ----------

/** Quita notas muy cortas o muy débiles y une la misma nota repetida con un hueco mínimo. */
export function cleanNotes(notes: HeardNote[], minAmplitude = 0.3): HeardNote[] {
  const kept = notes.filter((note) => note.duration >= 0.08 && note.amplitude >= minAmplitude).sort((a, b) => a.start - b.start);
  const merged: HeardNote[] = [];
  const lastByPitch = new Map<number, HeardNote>();
  for (const note of kept) {
    const previous = lastByPitch.get(note.midi);
    if (previous && note.start - (previous.start + previous.duration) < 0.03) {
      previous.duration = Math.max(previous.duration, note.start + note.duration - previous.start);
      continue;
    }
    const copy = { ...note };
    merged.push(copy);
    lastByPitch.set(note.midi, copy);
  }
  return merged;
}

// ---------- Tempo y compás ----------

/**
 * Tempo por autocorrelación de los ataques (agrupados cada 10 ms), entre 60 y 180 BPM, con preferencia
 * por tempos cercanos a 100. `offset` es el segundo del primer tiempo.
 */
export function estimateTempo(notes: HeardNote[]): { bpm: number; offset: number } {
  if (notes.length < 4) return { bpm: 100, offset: notes[0]?.start ?? 0 };
  const STEP = 0.01;
  const end = Math.max(...notes.map((note) => note.start)) + 1;
  const envelope = new Float32Array(Math.ceil(end / STEP));
  for (const note of notes) envelope[Math.floor(note.start / STEP)] += 0.5 + note.amplitude;
  let best = { bpm: 100, score: -Infinity };
  for (let bpm = 60; bpm <= 180; bpm++) {
    const lag = 60 / bpm / STEP;
    let sum = 0;
    for (let i = 0; i < envelope.length; i++) {
      if (envelope[i] === 0) continue;
      // Lag fraccionario: se reparte entre las dos casillas vecinas
      const j = i + lag;
      const low = Math.floor(j);
      const frac = j - low;
      sum += envelope[i] * ((envelope[low] ?? 0) * (1 - frac) + (envelope[low + 1] ?? 0) * frac);
    }
    const preference = Math.exp(-0.5 * (Math.log2(bpm / 100) / 0.6) ** 2);
    const score = sum * preference;
    if (score > best.score) best = { bpm, score };
  }
  const period = 60 / best.bpm;
  // Fase: el desplazamiento que deja más ataques cerca de la rejilla de tiempos
  let offset = 0;
  let bestFit = -Infinity;
  for (let k = 0; k < 20; k++) {
    const candidate = (period * k) / 20;
    const fit = notes.reduce((total, note) => {
      const phase = (((note.start - candidate) / period) % 1 + 1) % 1;
      return total + Math.cos(phase * 2 * Math.PI) * (0.5 + note.amplitude);
    }, 0);
    if (fit > bestFit) {
      bestFit = fit;
      offset = candidate;
    }
  }
  const first = Math.min(...notes.map((note) => note.start));
  while (offset + period <= first) offset += period;
  while (offset > first + period / 2) offset -= period;
  return { bpm: best.bpm, offset };
}

/** 3/4 o 4/4: qué agrupación de tiempos repite mejor los acentos (los graves y fuertes pesan más). */
export function estimateMeter(beatsOfNotes: { beat: number; weight: number }[]): 3 | 4 {
  const strength = (group: number) => {
    const bins = new Array(group).fill(0);
    for (const item of beatsOfNotes) bins[Math.round(item.beat) % group] += item.weight;
    const total = bins.reduce((a, b) => a + b, 0) || 1;
    return Math.max(...bins) / total - 1 / group;
  };
  return strength(3) > strength(4) * 1.25 ? 3 : 4;
}

// ---------- Tonalidad (perfiles de Krumhansl) ----------

const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function correlation(a: number[], b: number[]): number {
  const mean = (list: number[]) => list.reduce((x, y) => x + y, 0) / list.length;
  const ma = mean(a);
  const mb = mean(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

export type Key = { tonic: number; mode: 'major' | 'minor' };

/** Tonalidad más probable con la duración de cada clase de nota. */
export function estimateKey(notes: { midi: number; duration: number }[]): Key {
  const histogram = new Array(12).fill(0);
  for (const note of notes) histogram[note.midi % 12] += note.duration;
  let best: Key & { score: number } = { tonic: 0, mode: 'major', score: -Infinity };
  for (let tonic = 0; tonic < 12; tonic++) {
    for (const mode of ['major', 'minor'] as const) {
      const profile = mode === 'major' ? MAJOR_PROFILE : MINOR_PROFILE;
      const rotated = histogram.map((_, i) => histogram[(i + tonic) % 12]);
      const score = correlation(rotated, profile);
      if (score > best.score) best = { tonic, mode, score };
    }
  }
  return { tonic: best.tonic, mode: best.mode };
}

/** Armadura (sostenidos positivos, bemoles negativos) de una tonalidad. */
export function keyFifths(key: Key): number {
  const majorTonic = key.mode === 'major' ? key.tonic : (key.tonic + 3) % 12;
  const FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5]; // Do, Re♭, Re, Mi♭, Mi, Fa, Fa♯, Sol, La♭, La, Si♭, Si
  return FIFTHS[majorTonic];
}

/** Semitonos para llevar la tonalidad a Do, Sol o Fa mayor (o La, Mi o Re menor), lo más cerca posible. */
export function simplifyShift(key: Key): number {
  const targets = key.mode === 'major' ? [0, 7, 5] : [9, 4, 2];
  let best = 0;
  let bestDistance = Infinity;
  for (const target of targets) {
    for (const shift of [target - key.tonic - 12, target - key.tonic, target - key.tonic + 12]) {
      if (Math.abs(shift) < bestDistance) {
        bestDistance = Math.abs(shift);
        best = shift;
      }
    }
  }
  return best;
}

// ---------- Acordes ----------

export type Chord = { root: number; minor: boolean; dim: boolean };

/** Los acordes de la tonalidad: I ii iii IV V vi (y vii° no se usa) o i III iv v V VI VII en menor. */
export function diatonicChords(key: Key): Chord[] {
  const t = key.tonic;
  if (key.mode === 'major')
    return [
      { root: t, minor: false, dim: false },
      { root: t + 2, minor: true, dim: false },
      { root: t + 4, minor: true, dim: false },
      { root: t + 5, minor: false, dim: false },
      { root: t + 7, minor: false, dim: false },
      { root: t + 9, minor: true, dim: false },
    ].map((chord) => ({ ...chord, root: chord.root % 12 }));
  return [
    { root: t, minor: true, dim: false },
    { root: t + 3, minor: false, dim: false },
    { root: t + 5, minor: true, dim: false },
    { root: t + 7, minor: true, dim: false },
    { root: t + 7, minor: false, dim: false },
    { root: t + 8, minor: false, dim: false },
    { root: t + 10, minor: false, dim: false },
  ].map((chord) => ({ ...chord, root: chord.root % 12 }));
}

export function chordTones(chord: Chord): number[] {
  return [chord.root, (chord.root + (chord.minor ? 3 : 4)) % 12, (chord.root + 7) % 12];
}

/** El acorde de la tonalidad que mejor explica las notas de un tramo; el bajo cuenta doble. */
export function bestChord(chroma: number[], bass: number | null, key: Key, previous: Chord | null): Chord {
  let best = diatonicChords(key)[0];
  let bestScore = -Infinity;
  const total = chroma.reduce((a, b) => a + b, 0) || 1;
  for (const chord of diatonicChords(key)) {
    const tones = chordTones(chord);
    let score = tones.reduce((sum, tone) => sum + chroma[tone], 0) / total;
    score -= (chroma.reduce((sum, value, pc) => (tones.includes(pc) ? sum : sum + value), 0) / total) * 0.5;
    if (bass !== null && bass === chord.root) score += 0.25;
    else if (bass !== null && tones.includes(bass)) score += 0.08;
    // Pequeño premio al tónico y a no cambiar de acorde sin motivo
    if (chord.root === key.tonic) score += 0.02;
    if (previous && previous.root === chord.root && previous.minor === chord.minor) score += 0.03;
    if (score > bestScore) {
      bestScore = score;
      best = chord;
    }
  }
  return best;
}

// ---------- Arreglo ----------

export type BeatNote = { midi: number; start: number; duration: number; weight: number };

/** Del tiempo en segundos al tiempo en negras, cuantizado a la rejilla. */
export function toBeats(notes: HeardNote[], tempo: { bpm: number; offset: number }, grid: number): BeatNote[] {
  const factor = tempo.bpm / 60;
  return notes
    .map((note) => {
      const start = Math.max(0, Math.round(((note.start - tempo.offset) * factor) / grid) * grid);
      const duration = Math.max(grid, Math.round((note.duration * factor) / grid) * grid);
      return { midi: note.midi, start, duration, weight: note.amplitude * note.duration };
    })
    .sort((a, b) => a.start - b.start || b.midi - a.midi);
}

/** Melodía de una sola voz: en cada momento, la nota más aguda que suena (desde Sol3). */
export function extractMelody(notes: BeatNote[], lowest = 55): BeatNote[] {
  const candidates = notes.filter((note) => note.midi >= lowest);
  const byStart = new Map<number, BeatNote>();
  for (const note of candidates) {
    const current = byStart.get(note.start);
    if (!current || note.midi > current.midi) byStart.set(note.start, { ...note });
  }
  const melody = [...byStart.values()].sort((a, b) => a.start - b.start);
  // Sin encimarse: cada nota dura hasta que empieza la siguiente; y una nota más grave que suena
  // mientras la anterior todavía no termina se descarta si es más débil (suele ser acompañamiento).
  const result: BeatNote[] = [];
  for (const note of melody) {
    const last = result[result.length - 1];
    if (last && note.start < last.start + last.duration && note.midi < last.midi - 2 && note.weight < last.weight) continue;
    if (last && last.start + last.duration > note.start) last.duration = Math.max(0.25, note.start - last.start);
    // Basic Pitch suele cortar las notas antes de tiempo: un hueco de medio tiempo o menos se llena (legato)
    if (last && note.start - (last.start + last.duration) <= 0.5 + 1e-9) last.duration = note.start - last.start;
    result.push(note);
  }
  return result;
}

/** Sube o baja por octavas para que la nota quede dentro del rango. */
export function foldIntoRange(midi: number, low: number, high: number): number {
  let value = midi;
  while (value < low) value += 12;
  while (value > high) value -= 12;
  return value;
}

/** Desplaza la melodía completa por octavas para que su mediana quede cerca de Si4; luego dobla las notas sueltas. */
export function placeMelody(notes: BeatNote[], low = 60, high = 79): BeatNote[] {
  if (notes.length === 0) return notes;
  const sorted = notes.map((note) => note.midi).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const shift = Math.round((71 - median) / 12) * 12;
  return notes.map((note) => ({ ...note, midi: foldIntoRange(note.midi + shift, low, high) }));
}

/** Voces de la mano izquierda (Do3–Si3) para un acorde. */
function leftHandChord(chord: Chord): number[] {
  return chordTones(chord)
    .map((pc) => 48 + pc)
    .sort((a, b) => a - b);
}

function leftHand(chords: { start: number; length: number; chord: Chord }[], level: ArrangeLevel): ScoreEvent[] {
  const events: ScoreEvent[] = [];
  for (const { start, length, chord } of chords) {
    const root = 48 + chord.root;
    if (level === 'facil') {
      events.push({ start, duration: length, midis: [root] });
    } else if (level === 'medio') {
      events.push({ start, duration: length, midis: leftHandChord(chord) });
    } else {
      // Bajo Alberti en corcheas: fundamental, quinta, tercera, quinta
      const [first, third, fifth] = [root, 48 + chordTones(chord)[1], 48 + chordTones(chord)[2]].map((midi, i) =>
        i === 0 ? midi : midi < root ? midi + 12 : midi,
      );
      const pattern = [first, fifth, third, fifth];
      for (let t = 0; t < length - 1e-9; t += 0.5) events.push({ start: start + t, duration: 0.5, midis: [pattern[Math.round(t / 0.5) % 4]] });
    }
  }
  return events;
}

export type Arrangement = {
  model: ScoreModel;
  bpm: number;
  beats: 3 | 4;
  key: Key;
  /** Semitonos que se transportó para simplificar la tonalidad. */
  shift: number;
  bars: number;
  notes: number;
  chords: string[];
};

const CHORD_LETTERS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const chordLabel = (chord: Chord) => `${CHORD_LETTERS[chord.root]}${chord.minor ? 'm' : ''}`;

export type ArrangeOptions = { title: string; kind: SongKind; level: ArrangeLevel; simplify: boolean; bpm?: number };

/** De las notas escuchadas a una partitura para piano. */
export function arrange(heard: HeardNote[], options: ArrangeOptions): Arrangement {
  const cleaned = cleanNotes(heard);
  if (cleaned.length === 0) throw new Error('No se escucharon notas claras en el audio.');
  const detected = estimateTempo(cleaned);
  const tempo = { bpm: options.bpm ?? detected.bpm, offset: detected.offset };
  const grid = options.level === 'completo' ? 0.25 : 0.5;
  const beatNotes = toBeats(cleaned, tempo, grid);
  const beats = estimateMeter(beatNotes.filter((note) => Number.isInteger(note.start)).map((note) => ({ beat: note.start, weight: note.weight * (note.midi < 55 ? 2 : 1) })));

  const key = estimateKey(cleaned);
  const shift = options.simplify ? simplifyShift(key) : 0;
  const finalKey: Key = { tonic: (((key.tonic + shift) % 12) + 12) % 12, mode: key.mode };
  const shifted = beatNotes.map((note) => ({ ...note, midi: note.midi + shift }));
  const end = Math.max(...shifted.map((note) => note.start + note.duration));
  const bars = Math.max(1, Math.ceil(end / beats));
  const base = { title: options.title, composer: 'Arreglo de Data a partir de un audio', tempo: tempo.bpm, beats, beatType: 4, fifths: keyFifths(finalKey) };

  // Piano solo: se respetan todas las notas, repartidas en dos manos por altura
  if (options.kind === 'piano') {
    const { right, left } = notesToHands(
      shifted.map((note) => ({ midi: note.midi, startBeats: note.start, durationBeats: note.duration })),
      grid,
    );
    return { model: { ...base, right, left }, bpm: tempo.bpm, beats, key: finalKey, shift, bars, notes: shifted.length, chords: [] };
  }

  const melody = placeMelody(extractMelody(shifted));
  // Un acorde por compás (dos por compás en el nivel completo si el compás es de 4)
  const span = options.level === 'completo' && beats === 4 ? 2 : beats;
  const chords: { start: number; length: number; chord: Chord }[] = [];
  let previous: Chord | null = null;
  for (let start = 0; start < bars * beats - 1e-9; start += span) {
    const chroma = new Array(12).fill(0);
    let bass: { midi: number; weight: number } | null = null;
    for (const note of shifted) {
      const overlap = Math.min(note.start + note.duration, start + span) - Math.max(note.start, start);
      if (overlap <= 0) continue;
      chroma[note.midi % 12] += overlap * (0.5 + note.weight);
      if (note.midi < 60 && (!bass || note.midi < bass.midi)) bass = { midi: note.midi, weight: overlap };
    }
    const chord = bestChord(chroma, bass ? bass.midi % 12 : null, finalKey, previous);
    chords.push({ start, length: span, chord });
    previous = chord;
  }
  const right: ScoreEvent[] = melody.map((note) => ({ start: note.start, duration: note.duration, midis: [note.midi] }));
  const left = leftHand(chords, options.level);
  return {
    model: { ...base, right, left },
    bpm: tempo.bpm,
    beats,
    key: finalKey,
    shift,
    bars,
    notes: right.length,
    chords: chords.map((item) => chordLabel(item.chord)),
  };
}
