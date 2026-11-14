// Escuchar tu pasada (docs/modulos/03-practica.md): lo que el alumno tocó en modo tiempo se guarda con sus
// duraciones y se puede volver a oír, junto a cómo va la partitura. Sin pantalla, para poder probarlo.
import type { ExpectedNote } from '../score/timeline';

/** Una nota para reproducir: cuándo empieza y cuánto dura, en ms desde el primer tiempo de la pasada. */
export type TakeNote = { midi: number; startMs: number; durationMs: number; velocity: number };

/** Una tecla que se quedó sin soltar (o se soltó después de terminar la pasada) suena esto. */
const DEFAULT_DURATION_MS = 400;
/** Lo más que suena una nota al reproducirla, por si la tecla se quedó presionada. */
const MAX_DURATION_MS = 6000;
/** Silencio que se deja antes de la primera nota al reproducir. */
const LEAD_IN_MS = 150;
/** Fuerza con la que suena la partitura al escucharla. */
const IDEAL_VELOCITY = 76;

/** Lo que se va apuntando mientras el alumno toca. */
export type TakeRecorder = { notes: TakeNote[]; held: Map<number, TakeNote> };

export function createTakeRecorder(): TakeRecorder {
  return { notes: [], held: new Map() };
}

/** Una tecla presionada: `t` va en ms desde el primer tiempo de la pasada (negativo si fue en el conteo). */
export function takeNoteOn(recorder: TakeRecorder, midi: number, velocity: number, t: number): void {
  const note = { midi, startMs: t, durationMs: DEFAULT_DURATION_MS, velocity };
  recorder.notes.push(note);
  recorder.held.set(midi, note);
}

/** Una tecla soltada: fija la duración de la nota que estaba sonando en esa tecla. */
export function takeNoteOff(recorder: TakeRecorder, midi: number, t: number): void {
  const note = recorder.held.get(midi);
  if (!note) return;
  note.durationMs = Math.min(MAX_DURATION_MS, Math.max(30, t - note.startMs));
  recorder.held.delete(midi);
}

/** Las notas de la partitura como se tocarían a ese tempo, para compararlas con la pasada. */
export function idealTake(expected: ExpectedNote[], bpm: number): TakeNote[] {
  const beatMs = 60000 / bpm;
  return expected.map((note) => ({
    midi: note.midi,
    startMs: note.startBeats * beatMs,
    // Un poco menos que la figura completa, para que dos notas iguales seguidas se oigan separadas
    durationMs: Math.max(60, note.durationBeats * beatMs - 30),
    velocity: IDEAL_VELOCITY,
  }));
}

/** Cuánto dura la reproducción, contando el silencio del principio. */
export function takeLengthMs(notes: TakeNote[]): number {
  if (notes.length === 0) return 0;
  const first = Math.min(...notes.map((note) => note.startMs));
  return Math.max(...notes.map((note) => note.startMs + note.durationMs)) - first + LEAD_IN_MS;
}

type Timers = { set: (fn: () => void, ms: number) => number; clear: (id: number) => void };

/**
 * Reproduce las notas con sus tiempos y duraciones; la primera suena casi de inmediato, sin el silencio de antes.
 * Devuelve la función para detenerla, que también apaga lo que esté sonando. `onEnd` solo se llama si llegó al final.
 */
export function playTake(
  notes: TakeNote[],
  play: (midi: number, velocity: number, on: boolean) => void,
  onEnd: () => void,
  timers: Timers = { set: (fn, ms) => window.setTimeout(fn, ms), clear: (id) => window.clearTimeout(id) },
): () => void {
  const pending: number[] = [];
  // Cuántas veces está sonando cada tecla: una nota repetida no se apaga con el final de la anterior
  const sounding = new Map<number, number>();
  const first = notes.length ? Math.min(...notes.map((note) => note.startMs)) : 0;

  for (const note of notes) {
    const start = note.startMs - first + LEAD_IN_MS;
    pending.push(
      timers.set(() => {
        sounding.set(note.midi, (sounding.get(note.midi) ?? 0) + 1);
        play(note.midi, note.velocity, true);
      }, start),
      timers.set(() => {
        const left = (sounding.get(note.midi) ?? 1) - 1;
        if (left > 0) sounding.set(note.midi, left);
        else {
          sounding.delete(note.midi);
          play(note.midi, 0, false);
        }
      }, start + note.durationMs),
    );
  }
  pending.push(timers.set(onEnd, takeLengthMs(notes) + 50));

  return () => {
    pending.forEach((id) => timers.clear(id));
    for (const midi of sounding.keys()) play(midi, 0, false);
    sounding.clear();
  };
}
