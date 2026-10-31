// Composición (docs/modulos/08-herramientas.md): de lo que tocas con el metrónomo a una partitura.
// Sin pantalla ni audio, para poder probarlo con notas inventadas.
import { HAND_SPLIT, notesToHands, type RawNote } from '../import/midi';
import { normalizeEvents, type ScoreModel } from '../import/model';
import { estimateKey, keyFifths } from '../mp3/arrange';

/** Una nota tocada durante la grabación, en el reloj de performance.now(); `off` es null si seguía sonando al detener. */
export type PlayedNote = { midi: number; on: number; off: number | null };

export type RecordingClock = {
  /** Momento del tiempo 1 del primer compás que se graba (después del conteo). */
  startPerf: number;
  /** Momento en que se detuvo la grabación: ahí terminan las notas que seguían sonando. */
  stopPerf: number;
  /** Negras por minuto. */
  bpm: number;
  /** Latencia calibrada: se resta a cada nota, igual que al calificar. */
  latencyMs: number;
};

/** Las notas que se adelantan al primer tiempo hasta esto (en negras) cuentan como tocadas en el 1. */
const EARLY_BEATS = 0.25;

/** De milisegundos a negras desde el primer tiempo. Descarta lo que se tocó durante el conteo. */
export function playedToBeats(played: PlayedNote[], clock: RecordingClock): RawNote[] {
  const msPerBeat = 60000 / clock.bpm;
  return played
    .map((note) => {
      const on = note.on - clock.latencyMs;
      const off = (note.off ?? clock.stopPerf) - clock.latencyMs;
      return { midi: note.midi, startBeats: (on - clock.startPerf) / msPerBeat, durationBeats: Math.max(0, off - on) / msPerBeat };
    })
    .filter((note) => note.startBeats >= -EARLY_BEATS)
    .map((note) => (note.startBeats < 0 ? { ...note, durationBeats: Math.max(0, note.durationBeats + note.startBeats), startBeats: 0 } : note))
    .sort((a, b) => a.startBeats - b.startBeats);
}

/** Ataques más juntos que esto (en negras) son un mismo acorde. */
const SAME_ONSET = 0.1;

/**
 * Al tocar legato casi siempre se suelta la tecla un poco antes de la siguiente: si el hueco es menor que
 * `ratio` del espacio entre los dos ataques, la nota se alarga hasta la siguiente para no llenar la partitura de silencios.
 */
export function legato(notes: RawNote[], ratio = 0.4): RawNote[] {
  const result: RawNote[] = [];
  for (const inHand of [notes.filter((note) => note.midi >= HAND_SPLIT), notes.filter((note) => note.midi < HAND_SPLIT)]) {
    const onsets = [...new Set(inHand.map((note) => note.startBeats))].sort((a, b) => a - b);
    for (const note of inHand) {
      const next = onsets.find((onset) => onset > note.startBeats + SAME_ONSET);
      const end = note.startBeats + note.durationBeats;
      if (next !== undefined && end < next && next - end < ratio * (next - note.startBeats)) {
        result.push({ ...note, durationBeats: next - note.startBeats });
      } else result.push(note);
    }
  }
  return result.sort((a, b) => a.startBeats - b.startBeats || a.midi - b.midi);
}

export type ComposeOptions = {
  title: string;
  /** Negras por minuto. */
  tempo: number;
  /** Tiempos por compás (el pulso es la negra). */
  beats: number;
  /** Figura más corta que se escribe, en negras: 1 = negra, 0.5 = corchea, 0.25 = semicorchea. */
  grid: number;
};

/** Con menos notas que estas no se adivina la tonalidad: se escribe sin armadura. */
const MIN_NOTES_FOR_KEY = 8;

/** De las notas tocadas (en negras) a una partitura para piano: cuantizada, en dos manos y con armadura. */
export function composeModel(notes: RawNote[], options: ComposeOptions): ScoreModel {
  const base = { title: options.title, composer: '', tempo: options.tempo, beats: options.beats, beatType: 4 };
  const audible = notes.filter((note) => note.durationBeats > 0 || note.startBeats >= 0);
  if (audible.length === 0) return { ...base, fifths: 0, right: [], left: [] };
  // Si empezaste a tocar unos compases después del conteo, esos compases vacíos no se escriben
  const first = Math.min(...audible.map((note) => note.startBeats));
  const shift = Math.max(0, Math.floor((first + options.grid / 2) / options.beats) * options.beats);
  const shifted = legato(audible.map((note) => ({ ...note, startBeats: note.startBeats - shift })));
  const { right, left } = notesToHands(shifted, options.grid);
  const fifths =
    audible.length >= MIN_NOTES_FOR_KEY ? keyFifths(estimateKey(audible.map((note) => ({ midi: note.midi, duration: Math.max(note.durationBeats, 0.25) })))) : 0;
  return { ...base, fifths, right: normalizeEvents(right), left: normalizeEvents(left) };
}

/** Compases que ocupa la partitura (para mostrarlo en pantalla). */
export function composedBars(model: ScoreModel): number {
  const end = Math.max(0, ...[...model.right, ...model.left].map((event) => event.start + event.duration));
  return Math.max(0, Math.ceil(end / model.beats - 1e-9));
}
