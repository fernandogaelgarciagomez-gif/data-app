// Mis compases difíciles (docs/modulos/03-practica.md): con los intentos guardados de una canción encuentra los compases
// donde más se falla y arma una práctica corta con el compás anterior, el difícil y el siguiente.
import type { Attempt } from '../progress/db';
import { SUGGESTED_SPEED, type Hands, type RunPlan } from './session';

/** Los intentos más viejos ya no dicen cómo toca hoy el alumno. */
export const HARD_DAYS = 30;
/** De cada compás se miran sus últimos intentos. */
const LAST_TRIES = 3;
/** Un compás deja de ser difícil cuando sale bien estas veces seguidas. */
const GOOD_IN_A_ROW = 2;
/** Por debajo de esto, el compás salió mal en ese intento. */
const FAIL_BELOW = 0.8;
/** Cuántos compases difíciles entran en una práctica: así se queda corta. */
const MAX_HARD = 3;
/** Si cuestan más de estos y son más de la mitad de la canción, conviene aprenderla por partes. */
const MANY = 4;

const EPSILON = 1e-6;

/** Aciertos y fallos de cada compás en el modo espera. */
export type Tally = Record<number, { ok: number; fail: number }>;

/** En qué compás cae un tiempo de la partitura. */
export function measureAt(plan: RunPlan, beat: number): number | undefined {
  return plan.measures.findLast((measure) => measure.startBeats <= beat + EPSILON)?.number;
}

export function countNote(tally: Tally, measure: number, ok: boolean): Tally {
  const { ok: right, fail } = tally[measure] ?? { ok: 0, fail: 0 };
  return { ...tally, [measure]: ok ? { ok: right + 1, fail } : { ok: right, fail: fail + 1 } };
}

/** El resultado de cada compás del tramo, sin la entrada, como se guarda en el intento. */
export function tallyScores(tally: Tally, plan: RunPlan): Pick<Attempt, 'numeros' | 'compases'> {
  const graded = plan.measures.filter((measure) => measure.startBeats >= plan.offsetBeats + plan.leadBeats - EPSILON);
  const numeros = [...new Set(graded.map((measure) => measure.number))];
  return { numeros, compases: numeros.map((number) => (tally[number] ? tally[number].ok / (tally[number].ok + tally[number].fail) : null)) };
}

export type HardMeasure = {
  number: number;
  /** En cuántos de sus últimos intentos (`tries`) salió mal. */
  fails: number;
  tries: number;
  /** Promedio de esos intentos, 0–1. */
  score: number;
  /** Con qué mano se falló la última vez. */
  hands: Hands;
};

/**
 * Los compases que cuestan, del más difícil al menos: los que salieron mal en alguno de sus dos últimos intentos.
 * `numbers`: los compases de la partitura, en orden. Los intentos de antes del 2026-12-24 no guardaban de qué compás era
 * cada resultado; solo se entienden los de la pieza completa.
 */
export function hardMeasures(attempts: Attempt[], numbers: number[], now: number): HardMeasure[] {
  const recent = attempts.filter((attempt) => now - attempt.fecha <= HARD_DAYS * 86_400_000).sort((a, b) => b.fecha - a.fecha);
  const tries = new Map<number, { score: number; failed: boolean; hands: Hands }[]>();
  for (const { compases, numeros, completa, blancos, manos } of recent) {
    if (!compases) continue;
    const names = numeros ?? (completa && compases.length === numbers.length ? numbers : []);
    names.forEach((number, i) => {
      const score = compases[i];
      const list = tries.get(number) ?? [];
      if (score === null || score === undefined || list.length === LAST_TRIES) return;
      tries.set(number, [...list, { score, failed: score < FAIL_BELOW || (blancos?.includes(number) ?? false), hands: manos }]);
    });
  }
  return numbers
    .flatMap((number) => {
      const list = tries.get(number) ?? [];
      const failed = list.filter((item) => item.failed);
      if (!list.slice(0, GOOD_IN_A_ROW).some((item) => item.failed)) return [];
      return [{ number, fails: failed.length, tries: list.length, score: list.reduce((sum, item) => sum + item.score, 0) / list.length, hands: failed[0].hands }];
    })
    .sort((a, b) => b.fails - a.fails || a.score - b.score || a.number - b.number);
}

/** ¿Cuesta casi toda la canción? Entonces ayuda más Aprender paso a paso. */
export const isMostlyHard = (hard: HardMeasure[], numbers: number[]) => hard.length > MANY && hard.length > numbers.length / 2;

export type HardSpot = {
  /** Los compases difíciles, seguidos. */
  hard: HardMeasure[];
  /** El tramo que se toca: del compás anterior al siguiente. */
  from: number;
  to: number;
  hands: Hands;
};

/** Los más difíciles, con sus vecinos. Los que van seguidos se practican juntos. */
export function hardSpots(hard: HardMeasure[], numbers: number[]): HardSpot[] {
  const place = (measure: HardMeasure) => numbers.indexOf(measure.number);
  const groups: HardMeasure[][] = [];
  for (const measure of hard.slice(0, MAX_HARD).sort((a, b) => place(a) - place(b))) {
    const group = groups.at(-1);
    if (group && place(measure) - place(group.at(-1)!) === 1) group.push(measure);
    else groups.push([measure]);
  }
  const rank = (group: HardMeasure[]) => Math.min(...group.map((measure) => hard.indexOf(measure)));
  return groups
    .sort((a, b) => rank(a) - rank(b))
    .map((group) => ({
      hard: group,
      from: numbers[Math.max(0, place(group[0]) - 1)],
      to: numbers[Math.min(numbers.length - 1, place(group.at(-1)!) + 1)],
      hands: group.every((measure) => measure.hands === group[0].hands) ? group[0].hands : 'both',
    }));
}

export type HardStep = { spot: number; mode: 'espera' | 'tiempo'; /** En % del tempo de la canción. */ speed: number };

/** Cada tramo se toca sin prisa, despacio con el pulso y a la velocidad de la canción. */
export function hardSteps(spots: HardSpot[]): HardStep[] {
  return spots.flatMap((_, spot): HardStep[] => [
    { spot, mode: 'espera', speed: 100 },
    { spot, mode: 'tiempo', speed: SUGGESTED_SPEED },
    { spot, mode: 'tiempo', speed: 100 },
  ]);
}

/** "el compás 5", "los compases 5 y 6" o "los compases 5, 6 y 7". */
export function nameMeasures(list: number[]): string {
  return list.length === 1 ? `el compás ${list[0]}` : `los compases ${list.slice(0, -1).join(', ')} y ${list.at(-1)}`;
}
