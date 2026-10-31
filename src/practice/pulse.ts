// Revisar el pulso con el metrónomo (docs/modulos/04-metronomo.md): cada nota tocada se compara con el pulso
// (o la subdivisión) más cercano y se dice si fue a tiempo, adelantada o atrasada. Sin pantalla, para poder probarlo.

export type PulseVerdict = 'on-time' | 'early' | 'late' | 'off';

export type PulseHit = { offset: number; verdict: PulseVerdict };

/** Notas más juntas que esto cuentan como un solo golpe (un acorde o las dos manos juntas). */
export const SAME_HIT_MS = 50;

/**
 * Diferencia en ms entre la nota y el punto más cercano de la rejilla (negativo = adelantada).
 * `lastBeat` es el último pulso que ya sonó y `period` lo que dura un pulso; la rejilla divide el pulso en `divisions`.
 */
export function gridOffset(t: number, lastBeat: number, period: number, divisions = 1): number {
  const step = period / divisions;
  const position = (t - lastBeat) / step;
  return t - (lastBeat + Math.round(position) * step);
}

/**
 * A tiempo, adelantada, atrasada o fuera de tiempo, con las ventanas de la exigencia elegida.
 * Las ventanas nunca pasan de un tercio del paso de la rejilla, para que a tempos rápidos no se encimen.
 */
export function judgePulse(offset: number, windows: { onTime: number; late: number }, step: number): PulseVerdict {
  const onTime = Math.min(windows.onTime, step / 3);
  const late = Math.min(windows.late, step / 2);
  const distance = Math.abs(offset);
  if (distance <= onTime) return 'on-time';
  if (distance > late) return 'off';
  return offset < 0 ? 'early' : 'late';
}

export type PulseSummary = {
  count: number;
  /** Fracción de golpes a tiempo, 0–1. */
  onTime: number;
  /** Desvío promedio en ms: negativo si te adelantas. */
  mean: number;
  /** Qué tanto varían los golpes (desviación estándar, ms): mientras más bajo, más parejo. */
  spread: number;
  tendency: 'adelantas' | 'atrasas' | 'parejo';
};

/** Resumen de los golpes: cuántos a tiempo, si tiendes a adelantarte o atrasarte y qué tan parejo vas. */
export function pulseSummary(hits: PulseHit[], tendencyMs = 15): PulseSummary {
  const counted = hits.filter((hit) => hit.verdict !== 'off');
  if (hits.length === 0) return { count: 0, onTime: 0, mean: 0, spread: 0, tendency: 'parejo' };
  const offsets = counted.map((hit) => hit.offset);
  const mean = offsets.length ? offsets.reduce((sum, value) => sum + value, 0) / offsets.length : 0;
  const spread = offsets.length ? Math.sqrt(offsets.reduce((sum, value) => sum + (value - mean) ** 2, 0) / offsets.length) : 0;
  return {
    count: hits.length,
    onTime: hits.filter((hit) => hit.verdict === 'on-time').length / hits.length,
    mean,
    spread,
    tendency: mean < -tendencyMs ? 'adelantas' : mean > tendencyMs ? 'atrasas' : 'parejo',
  };
}
