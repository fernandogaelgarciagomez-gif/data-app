// MIDI → partitura editable (docs/modulos/06-importar.md): leer con @tonejs/midi, cuantizar a semicorcheas
// y repartir en dos manos por altura. Los ritmos de un MIDI tocado a mano pueden salir raros: para eso está el editor.
import { Midi } from '@tonejs/midi';
import { quantize, type ScoreEvent, type ScoreModel } from './model';
import { UserError } from '../errors';

/** Do central: de aquí hacia arriba va la mano derecha. */
export const HAND_SPLIT = 60;

/** `hand`: si ya se sabe con qué mano va (por ejemplo, por el color de un video); si no, por altura. */
export type RawNote = { midi: number; startBeats: number; durationBeats: number; hand?: 'right' | 'left' };

/** Notas sueltas → eventos por mano, cuantizados y agrupados en acordes. */
export function notesToHands(notes: RawNote[], grid = 0.25): { right: ScoreEvent[]; left: ScoreEvent[] } {
  const hands = { right: new Map<number, ScoreEvent>(), left: new Map<number, ScoreEvent>() };
  for (const note of notes) {
    const start = quantize(note.startBeats, grid);
    const duration = Math.max(grid, quantize(note.durationBeats, grid));
    const hand = (note.hand ?? (note.midi >= HAND_SPLIT ? 'right' : 'left')) === 'right' ? hands.right : hands.left;
    const current = hand.get(start);
    if (current) {
      if (!current.midis.includes(note.midi)) current.midis.push(note.midi);
      current.duration = Math.max(current.duration, duration);
    } else hand.set(start, { start, duration, midis: [note.midi] });
  }
  const sorted = (map: Map<number, ScoreEvent>) => [...map.values()].sort((a, b) => a.start - b.start);
  return { right: sorted(hands.right), left: sorted(hands.left) };
}

/** Lee un archivo MIDI. Ignora la batería (canal 10). */
export function midiToModel(data: ArrayBuffer, title: string): ScoreModel {
  const midi = new Midi(data);
  const ppq = midi.header.ppq || 480;
  const tempo = Math.round(midi.header.tempos[0]?.bpm ?? 100);
  const [beats = 4, beatType = 4] = midi.header.timeSignatures[0]?.timeSignature ?? [4, 4];
  const notes: RawNote[] = midi.tracks
    .filter((track) => !track.instrument.percussion && track.channel !== 9)
    .flatMap((track) => track.notes.map((note) => ({ midi: note.midi, startBeats: note.ticks / ppq, durationBeats: note.durationTicks / ppq })));
  if (notes.length === 0) throw new UserError('El archivo MIDI no tiene notas de piano.');
  // Si la música empieza tarde (silencio inicial), se recorre al primer compás
  const measureBeats = beats * (4 / beatType);
  const first = Math.min(...notes.map((note) => note.startBeats));
  const shift = Math.floor(first / measureBeats) * measureBeats;
  const { right, left } = notesToHands(notes.map((note) => ({ ...note, startBeats: note.startBeats - shift })));
  return { title, composer: midi.header.name || '', tempo, beats, beatType, fifths: keyFifths(midi), right, left };
}

function keyFifths(midi: Midi): number {
  const key = midi.header.keySignatures[0];
  if (!key) return 0;
  const MAJOR: Record<string, number> = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6 };
  const MINOR: Record<string, number> = { A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, D: -1, G: -2, C: -3, F: -4, Bb: -5 };
  return (key.scale === 'minor' ? MINOR : MAJOR)[key.key] ?? 0;
}
