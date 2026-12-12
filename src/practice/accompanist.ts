// Bit acompaña a quien toca la melodía a su ritmo (docs/modulos/14-modo-exposicion.md): cada nota correcta dispara lo que la
// otra mano toca desde ahí hasta la siguiente nota de la melodía.
import type { ExpectedNote, ParsedScore } from '../score/timeline';
import type { RunPlan } from './session';

const EPSILON = 1e-6;
const VELOCITY = 66;
/** Lo más que dura un acompañamiento si ya nadie toca la nota que sigue. */
const MAX_HOLD_MS = 5000;

/** Lo que acompaña a la nota de la melodía en `beat` (contado desde el inicio del tramo). */
export function accompanimentAt(plan: RunPlan, beat: number): ExpectedNote[] {
  const next = Math.min(Infinity, ...plan.expected.filter((note) => note.startBeats > beat + EPSILON).map((note) => note.startBeats));
  return plan.accompaniment.filter((note) => note.startBeats > beat - EPSILON && note.startBeats < next - EPSILON);
}

/**
 * Deja una sola nota a la vez para quien toca: la más aguda de la mano derecha. Las demás del mismo momento pasan a la
 * otra mano, que toca Bit, y así un acorde no detiene a un principiante.
 */
export function melodyOnly(score: ParsedScore): ParsedScore {
  const top = new Map<number, ExpectedNote>();
  for (const note of score.notes) {
    if (note.hand !== 'right') continue;
    const best = top.get(note.startBeats);
    if (!best || note.midi > best.midi) top.set(note.startBeats, note);
  }
  return { ...score, notes: score.notes.map((note) => (note.hand === 'right' && top.get(note.startBeats) !== note ? { ...note, hand: 'left' } : note)) };
}

export type Accompanist = { follow: (plan: RunPlan, beat: number, bpm: number) => void; stop: () => void };

export function createAccompanist(play: (midi: number, velocity: number, on: boolean) => void): Accompanist {
  let timers: ReturnType<typeof setTimeout>[] = [];
  const sounding = new Set<number>();
  const silence = () => {
    for (const midi of sounding) play(midi, 0, false);
    sounding.clear();
  };
  const cancel = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  return {
    follow(plan, beat, bpm) {
      cancel();
      // Cada golpe calla al anterior, como cambiar de acorde: quien toca lento sigue oyendo el último
      const groups = new Map<number, number[]>();
      for (const note of accompanimentAt(plan, beat)) groups.set(note.startBeats, [...(groups.get(note.startBeats) ?? []), note.midi]);
      const strike = (notes: number[]) => {
        silence();
        for (const midi of new Set(notes)) {
          sounding.add(midi);
          play(midi, VELOCITY, true);
        }
      };
      let lastMs = 0;
      for (const [start, notes] of [...groups].sort(([a], [b]) => a - b)) {
        const ms = ((start - beat) * 60000) / bpm;
        lastMs = Math.max(lastMs, ms);
        if (ms < 1) strike(notes);
        else timers.push(setTimeout(() => strike(notes), ms));
      }
      timers.push(setTimeout(silence, lastMs + MAX_HOLD_MS));
    },
    stop() {
      cancel();
      silence();
    },
  };
}
