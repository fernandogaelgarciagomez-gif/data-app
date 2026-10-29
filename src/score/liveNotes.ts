// Lógica del pentagrama en vivo (modo libre), separada del dibujo para poder probarla.

/** Notas que empezaron casi al mismo tiempo se dibujan juntas, como un acorde. */
export const CHORD_WINDOW_MS = 50;
export const MAX_CHORDS = 16;

export type Chord = { id: number; t: number; midis: number[] };

const VEX_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];

/** Agrega una nota tocada: se une al último acorde si llegó dentro de la ventana, si no, abre uno nuevo. */
export function addNote(chords: Chord[], midi: number, t: number, id: number, max = MAX_CHORDS): Chord[] {
  const last = chords[chords.length - 1];
  if (last && t - last.t <= CHORD_WINDOW_MS && t >= last.t) {
    if (last.midis.includes(midi)) return chords;
    const merged = { ...last, midis: [...last.midis, midi].sort((a, b) => a - b) };
    return [...chords.slice(0, -1), merged];
  }
  return [...chords, { id, t, midis: [midi] }].slice(-max);
}

/** Do central y arriba en clave de Sol; abajo del Do central en clave de Fa (docs/modulos/02-partitura.md). */
export function splitByClef(midis: number[], splitPoint = 60): { treble: number[]; bass: number[] } {
  return {
    treble: midis.filter((midi) => midi >= splitPoint),
    bass: midis.filter((midi) => midi < splitPoint),
  };
}

/** Formato de VexFlow: 60 → "c/4", 61 → "c#/4". */
export function vexKey(midi: number): string {
  return `${VEX_NAMES[midi % 12]}/${Math.floor(midi / 12) - 1}`;
}

export function isSharp(midi: number): boolean {
  return VEX_NAMES[midi % 12].length === 2;
}
