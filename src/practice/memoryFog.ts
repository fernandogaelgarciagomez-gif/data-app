// La niebla de tocar de memoria (docs/modulos/03-practica.md): qué se ve y qué se nubla. Primero se ve la parte; al
// empezar se nubla lo que falta y se despeja lo que ya se tocó.
import type { RunPlan } from './session';

const EPSILON = 1e-6;

/** Antes de la primera nota, mientras se toca, y al terminar. */
export type MemoryPhase = 'antes' | 'tocando' | 'fin';
/** `actual`: el compás donde va el cursor, nublado solo desde la nota que toca. */
export type FogCell = 'clara' | 'nublada' | 'actual';

type FogPlan = Pick<RunPlan, 'offsetBeats' | 'lengthBeats' | 'leadBeats' | 'measures'>;

/**
 * Cómo se ve cada compás escrito, en el orden de `numbers`. Un compás que se repite sigue nublado hasta que suena la
 * última vez: si no, en la segunda vuelta se podría leer. La entrada, que ya se sabe, nunca se nubla.
 */
export function fogCells(numbers: number[], plan: FogPlan, beat: number, phase: MemoryPhase): FogCell[] {
  if (phase === 'fin') return numbers.map(() => 'clara');
  const newFrom = plan.offsetBeats + plan.leadBeats;
  const current = plan.measures.findLast((measure) => measure.startBeats <= beat + EPSILON);
  return numbers.map((number) => {
    const times = plan.measures.filter((measure) => measure.number === number);
    if (times.length === 0) return 'nublada';
    if (phase === 'antes' || times.every((measure) => measure.startBeats < newFrom - EPSILON)) return 'clara';
    if (times.some((measure) => measure.startBeats > beat + EPSILON)) return 'nublada';
    return current?.number === number ? 'actual' : 'clara';
  });
}

/** En las notas que caen: si se ve la nota que empieza en `startBeats`. `helping`: la app está dando la nota actual. */
export function noteVisible(startBeats: number, plan: FogPlan, beat: number, phase: MemoryPhase, helping: boolean): boolean {
  if (phase === 'fin') return true;
  if (startBeats < plan.offsetBeats - EPSILON || startBeats > plan.offsetBeats + plan.lengthBeats - EPSILON) return false;
  if (phase === 'antes' || startBeats < plan.offsetBeats + plan.leadBeats - EPSILON || startBeats < beat - EPSILON) return true;
  return helping && Math.abs(startBeats - beat) < EPSILON;
}
