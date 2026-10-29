// Calibración de latencia (docs/modulos/01-midi.md y 03-practica.md): la app marca pulsos, el alumno
// toca una tecla en cada uno y la diferencia típica se resta a las notas al calificar.

/** Pulsos de la calibración y cuántos del principio se ignoran (para agarrar el ritmo). */
export const CALIBRATION_CLICKS = 12;
export const WARMUP_CLICKS = 4;
export const CALIBRATION_BPM = 90;

/** Pares necesarios y dispersión máxima (desviación mediana absoluta) para aceptar el resultado. */
export const MIN_PAIRS = 5;
export const MAX_SPREAD_MS = 40;
export const LATENCY_RANGE = { min: -80, max: 300 };

export type CalibrationResult =
  | { ok: true; latencyMs: number; spreadMs: number; pairs: number }
  | { ok: false; reason: 'pocos' | 'disperso' | 'fuera-de-rango'; pairs: number; spreadMs?: number };

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

/** Empareja cada toque con el pulso más cercano (a menos de medio pulso) y devuelve las diferencias toque − pulso. */
export function pairTaps(clicks: number[], taps: number[], beatMs: number, warmup = WARMUP_CLICKS): number[] {
  const offsets: number[] = [];
  const used = new Set<number>();
  for (const tap of taps) {
    let best = -1;
    for (let i = warmup; i < clicks.length; i++) {
      if (!used.has(i) && (best < 0 || Math.abs(tap - clicks[i]) < Math.abs(tap - clicks[best]))) best = i;
    }
    if (best >= 0 && Math.abs(tap - clicks[best]) < beatMs / 2) {
      used.add(best);
      offsets.push(tap - clicks[best]);
    }
  }
  return offsets;
}

/** Latencia = mediana de las diferencias; se rechaza si hay pocos toques o están muy dispersos. */
export function computeLatency(offsets: number[]): CalibrationResult {
  if (offsets.length < MIN_PAIRS) return { ok: false, reason: 'pocos', pairs: offsets.length };
  const center = median(offsets);
  const spreadMs = Math.round(median(offsets.map((offset) => Math.abs(offset - center))));
  if (spreadMs > MAX_SPREAD_MS) return { ok: false, reason: 'disperso', pairs: offsets.length, spreadMs };
  const latencyMs = Math.round(center);
  if (latencyMs < LATENCY_RANGE.min || latencyMs > LATENCY_RANGE.max) {
    return { ok: false, reason: 'fuera-de-rango', pairs: offsets.length, spreadMs };
  }
  return { ok: true, latencyMs, spreadMs, pairs: offsets.length };
}
