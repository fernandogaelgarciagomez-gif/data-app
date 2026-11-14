// MP3 a piano (docs/modulos/07-mp3-a-piano.md): de las notas que escucha Basic Pitch a un arreglo para piano
// en tres niveles. Sin pantalla ni audio, para poder probarlo con notas inventadas.
import type { ScoreEvent, ScoreModel } from '../import/model';
import { HAND_SPLIT, notesToHands } from '../import/midi';
import { UserError } from '../errors';

/** Una nota escuchada en el audio (o leída de un video), en segundos. `hand`: si se sabe con qué mano va. */
export type HeardNote = { start: number; duration: number; midi: number; amplitude: number; hand?: 'right' | 'left' };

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

/**
 * Para notas exactas (los bloques de un video): el tempo con decimales, hasta 1.5 BPM alrededor de `bpm`, que deja
 * los inicios justo en la rejilla de corcheas, y el primer tiempo. Con 133 en lugar de 132 BPM, en 100 segundos la
 * rejilla se corre medio tiempo y las negras salen con puntillo. Si las notas no siguen un pulso, devuelve `null`.
 */
export function refineTempo(notes: HeardNote[], bpm: number): { bpm: number; offset: number } | null {
  if (notes.length < 8) return null;
  const starts = notes.map((note) => note.start);
  const fit = (value: number, division: number, offset = 0) => {
    const period = 60 / value / division;
    let re = 0;
    let im = 0;
    starts.forEach((t, i) => {
      const angle = (2 * Math.PI * (t - offset)) / period;
      const weight = division === 1 ? notes[i].duration : 1;
      re += Math.cos(angle) * weight;
      im += Math.sin(angle) * weight;
    });
    return { re, im, strength: Math.hypot(re, im) / starts.length };
  };
  let best = bpm;
  let bestStrength = -1;
  for (let step = -150; step <= 150; step++) {
    const value = bpm + step / 100;
    const { strength } = fit(value, 2);
    if (strength > bestStrength) {
      bestStrength = strength;
      best = value;
    }
  }
  if (bestStrength < 0.3) return null;
  const period = 60 / best;
  const eighth = period / 2;
  const { re, im } = fit(best, 2);
  let offset = ((((Math.atan2(im, re) / (2 * Math.PI)) * eighth) % eighth) + eighth) % eighth;
  // ¿El tiempo es esa corchea o la siguiente? La que deja más notas largas en el tiempo
  if (fit(best, 1, offset + eighth).re > fit(best, 1, offset).re) offset += eighth;
  const first = Math.min(...starts);
  while (offset > first + 1e-9) offset -= period;
  while (offset + period <= first + 1e-9) offset += period;
  return { bpm: best, offset };
}

/**
 * Para notas exactas: entre la mitad, el tempo estimado y el doble, el que escribe como corchea la nota corta
 * típica (el cuarto más corto de las distancias entre notas seguidas). Así una pieza a 132 no sale a 66 con todo en
 * semicorcheas. Con menos de 8 notas, el estimado.
 */
export function readableTempo(notes: HeardNote[], bpm: number): number {
  const starts = [...new Set(notes.map((note) => Math.round(note.start * 100) / 100))].sort((a, b) => a - b);
  const gaps = starts
    .slice(1)
    .map((start, i) => start - starts[i])
    .filter((gap) => gap > 0.06)
    .sort((a, b) => a - b);
  if (gaps.length < 8) return bpm;
  const short = gaps[Math.floor(gaps.length / 4)];
  const target = 60 / (2 * short);
  const options = [bpm / 2, bpm, bpm * 2].filter((value) => value >= 40 && value <= 220);
  return options.reduce((best, value) => (Math.abs(Math.log2(value / target)) < Math.abs(Math.log2(best / target)) ? value : best), bpm);
}

export type Pulse = { bpm: number; beats: 3 | 4 };

/** Qué tan juntos deben caer los inicios en la rejilla, y qué parte de ellos, para aceptarla. */
const GRID_STRENGTH = 0.8;
const GRID_SHARE = 0.9;
/** Ventana en que se busca la rejilla, en segundos; en un video largo revisarlo todo tardaría demasiado. */
const GRID_WINDOW = 45;
const MIN_GRID = 0.08;
const MAX_GRID = 4;
/** Lo que pierde un tempo en el que la mayoría de las notas duraría dos tiempos o más. */
const SPARSE_PENALTY = 0.5;

/**
 * Tempo y compás de notas precisas (las de un video), sin suponer cuál es la nota corta típica. La rejilla es el periodo
 * más grande en que casi todos los inicios caen; el tiempo es la división de la rejilla más cercana a un tempo común
 * (agrupar de a 3 solo si las notas lo muestran). El compás, por cada cuánto cambia la armonía, caen las notas largas y
 * se repite su ritmo. `null` si los inicios no siguen una rejilla (por ejemplo, si son poco precisos).
 */
export function inferPulse(input: HeardNote[]): Pulse | null {
  const notes = [...input].sort((a, b) => a.start - b.start);
  if (notes.length < 8) return null;
  const allStarts: number[] = [];
  for (const note of notes) if (!allStarts.length || note.start - allStarts[allStarts.length - 1] > 0.03) allStarts.push(note.start);
  if (allStarts.length < 4) return null;
  const first = allStarts[0];

  const phasor = (starts: number[], period: number) => {
    let re = 0;
    let im = 0;
    for (const t of starts) {
      const angle = (2 * Math.PI * (t - first)) / period;
      re += Math.cos(angle);
      im += Math.sin(angle);
    }
    return { strength: Math.hypot(re, im) / starts.length, phase: Math.atan2(im, re) };
  };
  const shareOnGrid = (starts: number[], period: number) => {
    const { phase } = phasor(starts, period);
    const tolerance = Math.max(0.03, 0.12 * period);
    const inside = starts.filter((t) => {
      const x = (t - first) / period - phase / (2 * Math.PI);
      return Math.abs(x - Math.round(x)) * period <= tolerance;
    });
    return inside.length / starts.length;
  };
  const sharpen = (starts: number[], center: number, span: number) => {
    let best = center;
    let bestStrength = -1;
    for (let i = -20; i <= 20; i++) {
      const candidate = center + (span * i) / 20;
      const { strength } = phasor(starts, candidate);
      if (strength > bestStrength) {
        bestStrength = strength;
        best = candidate;
      }
    }
    return best;
  };

  const windowed = allStarts.filter((t) => t <= first + GRID_WINDOW);
  const seconds = Math.max(1e-3, windowed[windowed.length - 1] - first);
  let grid = 0;
  for (let period = Math.min(MAX_GRID, seconds); period >= MIN_GRID; period -= Math.max(5e-5, (0.015 * period * period) / seconds)) {
    if (phasor(windowed, period).strength >= GRID_STRENGTH && shareOnGrid(windowed, period) >= GRID_SHARE) {
      grid = sharpen(windowed, period, 0.06 * period);
      break;
    }
  }
  if (!grid) return null;
  // Con todas las notas, para que en un video largo no se corra
  const total = allStarts[allStarts.length - 1] - first;
  if (total > seconds) {
    let span = 0.003 * grid;
    for (let round = 0; round < 3 && span * total > 1e-3; round++) {
      grid = sharpen(allStarts, grid, span);
      span /= 8;
    }
  }

  // Lo que suena en cada casilla de la rejilla
  const origin = first + (phasor(allStarts, grid).phase / (2 * Math.PI)) * grid;
  const count = Math.ceil((notes[notes.length - 1].start - origin) / grid) + 2;
  const energy = new Float64Array(count);
  const chroma = Array.from({ length: count }, () => new Float64Array(12));
  const slotOf = (note: HeardNote) => Math.max(0, Math.round((note.start - origin) / grid));
  for (const note of notes) {
    const weight = Math.sqrt(Math.min(note.duration / grid, 8)) * (note.midi < 55 ? 1.5 : 1);
    energy[slotOf(note)] += weight;
    chroma[slotOf(note)][note.midi % 12] += weight;
  }
  const concentrate = (values: Float64Array, period: number) => {
    const bins = new Float64Array(period);
    values.forEach((value, i) => (bins[i % period] += value));
    let peak = 0;
    let phase = 0;
    let sum = 0;
    bins.forEach((value, i) => {
      sum += value;
      if (value > peak) {
        peak = value;
        phase = i;
      }
    });
    return { share: peak / (sum || 1) - 1 / period, phase };
  };

  // El tiempo: la división más cercana a 100 BPM entre las que tienen sentido
  const triple = concentrate(energy, 3).share > 1.3 * concentrate(energy, 2).share;
  // Partir la rejilla (si todas las notas son largas, el tiempo es más corto que ella) solo en mitades: nada en las notas
  // dice que vaya en tercios, y con ellos una pieza a 78 con puras blancas salía a 117
  const options = [1 / 4, 1 / 2, 1, 2, 3, 4, 6, 8]
    .filter((factor) => triple || (factor !== 3 && factor !== 6))
    .map((factor) => ({ factor, bpm: 60 / (grid * factor) }))
    .filter(({ bpm }) => bpm >= 40 && bpm <= 200);
  if (options.length === 0) return null;
  // Lo normal es que entre una nota y la siguiente pase un tiempo o menos: si casi siempre pasan dos o más, ese tiempo es
  // demasiado corto (una pieza fácil a 66 con puras negras no va a 132 con puras blancas)
  const gaps = allStarts.slice(1).map((start, i) => start - allStarts[i]).sort((a, b) => a - b);
  const usualGap = gaps[Math.floor(gaps.length / 2)];
  const merit = ({ factor, bpm }: { factor: number; bpm: number }) =>
    -0.5 * (Math.log2(bpm / 100) / 0.5) ** 2 + (factor >= 2 ? concentrate(energy, factor).share : 0) - (usualGap >= 1.5 * (60 / bpm) ? SPARSE_PENALTY : 0);
  const chosen = options.reduce((best, option) => (merit(option) > merit(best) ? option : best));
  if (chosen.factor < 1) return { bpm: chosen.bpm, beats: 4 };

  // El compás, tiempo por tiempo
  const beatPhase = concentrate(energy, chosen.factor).phase;
  const length = Math.floor((count - beatPhase) / chosen.factor);
  if (length < 8) return { bpm: chosen.bpm, beats: 4 };
  const harmony = Array.from({ length }, () => new Float64Array(12));
  for (let slot = beatPhase; slot < count; slot++) {
    const beat = Math.floor((slot - beatPhase) / chosen.factor);
    if (beat < length) chroma[slot].forEach((value, pc) => (harmony[beat][pc] += value));
  }
  const changes = new Float64Array(length);
  for (let beat = 1; beat < length; beat++) {
    let dot = 0;
    let a = 0;
    let b = 0;
    for (let pc = 0; pc < 12; pc++) {
      dot += harmony[beat][pc] * harmony[beat - 1][pc];
      a += harmony[beat][pc] ** 2;
      b += harmony[beat - 1][pc] ** 2;
    }
    changes[beat] = a && b ? 1 - dot / Math.sqrt(a * b) : 0;
  }
  const held = new Float64Array(length);
  for (const note of notes) {
    const beat = Math.round((slotOf(note) - beatPhase) / chosen.factor);
    if (beat >= 0 && beat < length) held[beat] += note.duration;
  }
  const repeats = (lag: number) => {
    let dot = 0;
    let a = 0;
    let b = 0;
    for (let beat = 0; beat + lag < length; beat++) {
      dot += held[beat] * held[beat + lag];
      a += held[beat] ** 2;
      b += held[beat + lag] ** 2;
    }
    return a && b ? dot / Math.sqrt(a * b) : 0;
  };
  const accents = (beats: number) => concentrate(changes, beats).share + concentrate(held, beats).share;
  const three = accents(3) + 0.5 * Math.max(0, repeats(6) - repeats(8));
  const four = accents(4) + 0.5 * Math.max(0, repeats(8) - repeats(6));
  return { bpm: chosen.bpm, beats: three > four * 1.3 && three - four > 0.05 ? 3 : 4 };
}

/**
 * En qué tiempo empieza el compás (0 = en el primero que suena): donde caen más notas largas y graves, que suelen
 * marcar el primer tiempo. Solo para notas exactas; lo de antes del primer compás queda como anacrusa con silencios.
 */
export function downbeatShift(notes: BeatNote[], beats: number): number {
  const weight = new Array<number>(beats).fill(0);
  for (const note of notes) {
    if (Math.abs(note.start - Math.round(note.start)) > 1e-9) continue;
    weight[Math.round(note.start) % beats] += note.duration * (note.midi < 60 ? 2 : 1);
  }
  const strongest = weight.indexOf(Math.max(...weight));
  return (beats - strongest) % beats;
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

export type BeatNote = { midi: number; start: number; duration: number; weight: number; hand?: 'right' | 'left' };

/** Del tiempo en segundos al tiempo en negras, cuantizado a la rejilla. */
export function toBeats(notes: HeardNote[], tempo: { bpm: number; offset: number }, grid: number): BeatNote[] {
  const factor = tempo.bpm / 60;
  return notes
    .map((note) => {
      const start = Math.max(0, Math.round(((note.start - tempo.offset) * factor) / grid) * grid);
      // El final se cuantiza aparte para que la nota termine en la rejilla aunque empiece un poco corrida
      const end = Math.round(((note.start + note.duration - tempo.offset) * factor) / grid) * grid;
      const duration = Math.max(grid, end - start);
      return { midi: note.midi, start, duration, weight: note.amplitude * note.duration, ...(note.hand ? { hand: note.hand } : {}) };
    })
    .sort((a, b) => a.start - b.start || b.midi - a.midi);
}

/**
 * Para notas exactas: como `toBeats`, pero cada dos tiempos se elige la rejilla que les queda, la de siempre o la de
 * tresillos (tercios de tiempo). Solo se usan tresillos si la rejilla de siempre claramente no encaja y la de
 * tresillos sí: un temblor pequeño no se vuelve tresillo.
 */
export function toBeatsExact(notes: HeardNote[], tempo: { bpm: number; offset: number }, grid: number): BeatNote[] {
  const factor = tempo.bpm / 60;
  const raw = notes.map((note) => ({ note, start: (note.start - tempo.offset) * factor, end: (note.start + note.duration - tempo.offset) * factor }));
  // Se decide tiempo por tiempo (un tresillo de negras ocupa dos tiempos y puede empezar en cualquiera)
  // (una nota que cae apenas antes del tiempo, por el temblor, cuenta en ese tiempo)
  const spanOf = (beat: number) => Math.floor(beat + 0.1);
  const onsets = new Map<number, number[]>();
  for (const item of raw) (onsets.get(spanOf(item.start)) ?? onsets.set(spanOf(item.start), []).get(spanOf(item.start))!).push(item.start);
  const misses = (beats: number[], step: number) => beats.map((beat) => Math.abs(beat - Math.round(beat / step) * step));
  const rms = (values: number[]) => Math.sqrt(values.reduce((sum, value) => sum + value * value, 0) / values.length);
  const ternary = new Set<number>();
  // Un tresillo queda a lo más a 1/12 de tiempo de la rejilla de semicorcheas: se compara qué rejilla les queda mejor.
  // Con dos o más notas en el tiempo, se decide ahí mismo
  // (solo cuentan las notas donde las dos rejillas no coinciden: en el tiempo mismo les quedan bien las dos)
  const telling = (beats: number[]) => beats.filter((beat) => Math.abs(Math.round(beat / grid) * grid - Math.round(beat * 3) / 3) > 1e-6);
  for (const [span, all] of onsets) {
    const beats = telling(all);
    if (all.length < 2 || beats.length === 0) continue;
    const binary = misses(beats, grid);
    if (Math.max(...binary) > 0.04 && rms(misses(beats, 1 / 3)) < 0.6 * rms(binary)) ternary.add(span);
  }
  // Con una sola nota, solo si el tiempo de al lado es de tresillo y a la nota también le queda mejor el tercio
  for (const [span, beats] of onsets) {
    if (beats.length !== 1 || !(ternary.has(span - 1) || ternary.has(span + 1))) continue;
    const [binary] = misses(beats, grid);
    const [third] = misses(beats, 1 / 3);
    if (binary > 0.04 && third < binary * 0.6) ternary.add(span);
  }
  const snap = (beat: number) => {
    const step = ternary.has(spanOf(beat)) ? 1 / 3 : grid;
    return Math.round(beat / step) * step;
  };
  return raw
    .map(({ note, start: rawStart, end: rawEnd }) => {
      const start = Math.max(0, snap(rawStart));
      const shortest = ternary.has(spanOf(rawStart)) ? 1 / 3 : grid;
      return { midi: note.midi, start, duration: Math.max(shortest, snap(rawEnd) - start), weight: note.amplitude * note.duration, ...(note.hand ? { hand: note.hand } : {}) };
    })
    .sort((a, b) => a.start - b.start || b.midi - a.midi);
}

/**
 * Una nota que termina un poco antes de que empiece la siguiente de su mano se alarga hasta ella: los videos y los
 * audios casi siempre sueltan la tecla un instante antes, y sin esto una redonda sale como 3¾ tiempos. Un silencio
 * de verdad (más largo que la rejilla y que la décima parte de la nota) se respeta.
 */
export function closeSmallGaps<T extends { start: number; duration: number }>(notes: T[], handOf: (note: T) => string, grid: number): T[] {
  const byHand = new Map<string, number[]>();
  for (const note of notes) (byHand.get(handOf(note)) ?? byHand.set(handOf(note), []).get(handOf(note))!).push(note.start);
  for (const starts of byHand.values()) starts.sort((a, b) => a - b);
  return notes.map((note) => {
    const starts = byHand.get(handOf(note))!;
    // La última de la mano: hasta el tiempo entero más cercano, si le falta poco
    const next = starts.find((start) => start > note.start + 1e-9) ?? Math.round(note.start + note.duration);
    const gap = next - (note.start + note.duration);
    return gap > 1e-9 && gap <= Math.max(grid, note.duration * 0.1) + 1e-9 ? { ...note, duration: next - note.start } : note;
  });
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

/**
 * `exact`: las notas vienen de algo preciso (los bloques de un video), no de escuchar un audio: no se quitan las
 * cortas ni se unen dos iguales seguidas, porque una nota repetida de verdad deja un hueco muy chico.
 */
export type ArrangeOptions = {
  title: string;
  kind: SongKind;
  level: ArrangeLevel;
  simplify: boolean;
  bpm?: number;
  exact?: boolean;
  /** Las notas vienen de un video: el tempo y el compás salen de su rejilla (`inferPulse`), si la siguen. */
  fromVideo?: boolean;
  /** Compás elegido por el alumno; sin esto, el que se detecte. */
  beats?: 3 | 4;
};

/** De las notas escuchadas a una partitura para piano. */
export function arrange(heard: HeardNote[], options: ArrangeOptions): Arrangement {
  const cleaned = options.exact ? [...heard].filter((note) => note.duration > 0).sort((a, b) => a.start - b.start) : cleanNotes(heard);
  if (cleaned.length === 0) throw new UserError('No se escucharon notas claras en el audio.');
  const detected = estimateTempo(cleaned);
  const pulse = options.exact || options.fromVideo ? inferPulse(cleaned) : null;
  // Sin tempo elegido por el alumno: el de la rejilla de las notas; si no la siguen, el que se lee mejor (corcheas, no semicorcheas)
  const rough = { bpm: options.bpm ?? pulse?.bpm ?? (options.exact ? readableTempo(cleaned, detected.bpm) : detected.bpm), offset: detected.offset };
  // Notas exactas: tempo con decimales y fase justa (lo que se escribe en la partitura sigue redondeado)
  const tempo = (options.exact && refineTempo(cleaned, rough.bpm)) || rough;
  const grid = options.level === 'completo' ? 0.25 : 0.5;
  let beatNotes = options.exact ? toBeatsExact(cleaned, tempo, grid) : toBeats(cleaned, tempo, grid);
  const beats =
    options.beats ??
    (!options.bpm && pulse ? pulse.beats : estimateMeter(beatNotes.filter((note) => Number.isInteger(note.start)).map((note) => ({ beat: note.start, weight: note.weight * (note.midi < 55 ? 2 : 1) }))));
  if (options.exact) {
    // El compás donde caen las notas largas del bajo, sin compases vacíos al principio
    const moved = beatNotes.map((note) => ({ ...note, start: note.start + downbeatShift(beatNotes, beats) }));
    const empty = Math.floor(Math.min(...moved.map((note) => note.start)) / beats + 1e-9) * beats;
    beatNotes = moved.map((note) => ({ ...note, start: note.start - empty }));
  }

  const key = estimateKey(cleaned);
  const shift = options.simplify ? simplifyShift(key) : 0;
  const finalKey: Key = { tonic: (((key.tonic + shift) % 12) + 12) % 12, mode: key.mode };
  const shifted = beatNotes.map((note) => ({ ...note, midi: note.midi + shift }));
  const end = Math.max(...shifted.map((note) => note.start + note.duration));
  const bars = Math.max(1, Math.ceil(end / beats));
  const base = { title: options.title, composer: 'Arreglo de Data Piano a partir de un audio', tempo: Math.round(tempo.bpm), beats, beatType: 4, fifths: keyFifths(finalKey) };

  // Piano solo: se respetan todas las notas, cada una en su mano (la que trae, o por altura)
  if (options.kind === 'piano') {
    const handOf = (note: BeatNote) => note.hand ?? (note.midi >= HAND_SPLIT ? 'right' : 'left');
    const { right, left } = notesToHands(
      closeSmallGaps(shifted, handOf, grid).map((note) => ({ midi: note.midi, startBeats: note.start, durationBeats: note.duration, hand: handOf(note) })),
      // Las notas exactas ya vienen en su rejilla (con tresillos si los hay): no se vuelven a redondear a semicorcheas
      options.exact ? 1 / 12 : grid,
    );
    return { model: { ...base, right, left }, bpm: Math.round(tempo.bpm), beats, key: finalKey, shift, bars, notes: shifted.length, chords: [] };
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
    bpm: Math.round(tempo.bpm),
    beats,
    key: finalKey,
    shift,
    bars,
    notes: right.length,
    chords: chords.map((item) => chordLabel(item.chord)),
  };
}
