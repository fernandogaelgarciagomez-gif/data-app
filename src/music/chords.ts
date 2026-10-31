// Acordes (docs/modulos/08-herramientas.md): qué acorde suena con unas teclas y qué teclas tiene un acorde.
// Lo usan el detector de acordes y la explicación automática de partituras. Sin pantalla, para poder probarlo.
import type { Naming } from './notes';

export type ChordQuality = '7' | 'maj7' | 'm7' | 'major' | 'minor' | 'dim' | 'aug';

/** En este orden se prueban: con empate, gana el que tiene más notas. */
export const QUALITIES: { id: ChordQuality; suffix: string; intervals: number[]; name: string }[] = [
  { id: '7', suffix: '7', intervals: [0, 4, 7, 10], name: 'séptima' },
  { id: 'maj7', suffix: 'maj7', intervals: [0, 4, 7, 11], name: 'mayor séptima' },
  { id: 'm7', suffix: 'm7', intervals: [0, 3, 7, 10], name: 'menor séptima' },
  { id: 'major', suffix: '', intervals: [0, 4, 7], name: 'mayor' },
  { id: 'minor', suffix: 'm', intervals: [0, 3, 7], name: 'menor' },
  { id: 'dim', suffix: 'dim', intervals: [0, 3, 6], name: 'disminuido' },
  { id: 'aug', suffix: 'aug', intervals: [0, 4, 8], name: 'aumentado' },
];

/** Raíces en cifrado americano, con el bemol o el sostenido más común en cada tecla negra. */
export const ROOT_LETTERS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const ROOT_SOLFEGE = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
const ROOT_LETTERS_PRETTY = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

const INVERSIONS = ['estado fundamental', 'primera inversión', 'segunda inversión', 'tercera inversión'];

export type ChordAnalysis = {
  /** Cifrado americano: "Am7". */
  symbol: string;
  /** "La menor séptima" (o "A menor séptima" con nomenclatura americana). */
  name: string;
  root: number;
  quality: ChordQuality;
  /** 0 = el bajo es la fundamental; 1, 2 o 3 = el bajo es la tercera, la quinta o la séptima. null si el bajo no es del acorde. */
  inversion: number | null;
  inversionName: string | null;
};

export function rootName(root: number, naming: Naming): string {
  return (naming === 'abc' ? ROOT_LETTERS_PRETTY : ROOT_SOLFEGE)[((root % 12) + 12) % 12];
}

export function chordSymbol(root: number, quality: ChordQuality): string {
  return `${ROOT_LETTERS[((root % 12) + 12) % 12]}${QUALITIES.find((item) => item.id === quality)!.suffix}`;
}

export function chordName(root: number, quality: ChordQuality, naming: Naming): string {
  return `${rootName(root, naming)} ${QUALITIES.find((item) => item.id === quality)!.name}`;
}

/**
 * Acorde probable de un grupo de notas: el que cubre más notas, prefiriendo el bajo como fundamental.
 * null si no hay suficientes notas para decirlo.
 */
export function analyzeChord(midis: number[], naming: Naming = 'do-re-mi'): ChordAnalysis | null {
  const pcs = [...new Set(midis.map((midi) => midi % 12))];
  if (pcs.length < 3) return null;
  const bass = Math.min(...midis) % 12;
  let best: { root: number; quality: (typeof QUALITIES)[number]; score: number } | null = null;
  for (const root of pcs) {
    for (const quality of QUALITIES) {
      const tones = quality.intervals.map((interval) => (root + interval) % 12);
      if (!tones.every((tone) => pcs.includes(tone))) continue;
      const covered = pcs.filter((pc) => tones.includes(pc)).length;
      const extra = pcs.length - covered;
      const score = covered * 2 - extra * 2 + (root === bass ? 1 : 0) + quality.intervals.length * 0.1;
      if (!best || score > best.score) best = { root, quality, score };
    }
  }
  if (!best || best.score < 5) return null;
  const tones = best.quality.intervals.map((interval) => (best.root + interval) % 12);
  const inversion = tones.indexOf(bass);
  return {
    symbol: chordSymbol(best.root, best.quality.id),
    name: chordName(best.root, best.quality.id, naming),
    root: best.root,
    quality: best.quality.id,
    inversion: inversion >= 0 ? inversion : null,
    inversionName: inversion >= 0 ? INVERSIONS[inversion] : null,
  };
}

/** Solo el cifrado del acorde probable. */
export function detectChord(midis: number[]): string | null {
  return analyzeChord(midis)?.symbol ?? null;
}

/** Teclas de un acorde en estado fundamental, con la fundamental en la octava de `base` (por defecto la del Do central). */
export function chordKeys(root: number, quality: ChordQuality, base = 60): number[] {
  const start = base - (base % 12) + (((root % 12) + 12) % 12);
  return QUALITIES.find((item) => item.id === quality)!.intervals.map((interval) => start + interval);
}

const INTERVAL_NAMES = [
  'unísono',
  'segunda menor',
  'segunda mayor',
  'tercera menor',
  'tercera mayor',
  'cuarta justa',
  'tritono',
  'quinta justa',
  'sexta menor',
  'sexta mayor',
  'séptima menor',
  'séptima mayor',
  'octava',
];

/** Nombre del intervalo entre dos teclas (más de una octava se nombra como dentro de la octava). */
export function intervalName(a: number, b: number): string {
  const distance = Math.abs(a - b);
  if (distance === 0) return INTERVAL_NAMES[0];
  const within = distance % 12 === 0 ? 12 : distance % 12;
  return distance > 12 ? `${INTERVAL_NAMES[within]} (más de una octava)` : INTERVAL_NAMES[within];
}
