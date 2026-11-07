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

/** Con metrónomo, el ritmo se redondea a corcheas (docs/modulos/02-partitura.md). */
export const RHYTHM_GRID = 0.5;
/** La figura más larga que se dibuja es la redonda. */
export const MAX_FIGURE_BEATS = 4;

/**
 * Cuantización del modo libre: cuántas negras dura cada acorde, contando desde el clic del metrónomo
 * (`startMs`) hasta el acorde siguiente y redondeando a la rejilla. Sin el acorde siguiente todavía,
 * el último se dibuja como negra. Dos acordes que caen en el mismo punto de la rejilla duran una corchea.
 */
export function rhythmFor(chords: Chord[], startMs: number, bpm: number, grid = RHYTHM_GRID): number[] {
  const msPerBeat = 60000 / bpm;
  const at = chords.map((chord) => Math.round((chord.t - startMs) / msPerBeat / grid) * grid);
  return chords.map((_, i) => (i === chords.length - 1 ? 1 : Math.min(MAX_FIGURE_BEATS, Math.max(grid, at[i + 1] - at[i]))));
}

export type Figure = { beats: number; duration: 'w' | 'h' | 'q' | '8'; dots: 0 | 1 };

const FIGURES: Figure[] = [
  { beats: 4, duration: 'w', dots: 0 },
  { beats: 3, duration: 'h', dots: 1 },
  { beats: 2, duration: 'h', dots: 0 },
  { beats: 1.5, duration: 'q', dots: 1 },
  { beats: 1, duration: 'q', dots: 0 },
  { beats: 0.5, duration: '8', dots: 0 },
];

/** La figura más larga que no se pasa de la duración (2.5 negras se dibujan como blanca). */
export function figureFor(beats: number): Figure {
  return FIGURES.find((figure) => figure.beats <= beats + 1e-6) ?? FIGURES[FIGURES.length - 1];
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
