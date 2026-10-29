// Reglas del metrónomo (docs/modulos/04-metronomo.md). El sonido y el reloj están en src/audio/clock.ts.

export const BPM_MIN = 40;
export const BPM_MAX = 200;

export type Meter = '2/4' | '3/4' | '4/4' | '6/8';
export const METERS: Meter[] = ['2/4', '3/4', '4/4', '6/8'];

/** 1 = sin subdivisión, 2 = corcheas, 3 = tresillos. */
export type Subdivision = 1 | 2 | 3;

export function clampBpm(bpm: number): number {
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
}

/** Pulsos que marca el metrónomo por compás. En 6/8 marca 2 (negra con puntillo). */
export function clicksPerBar(meter: Meter): number {
  return meter === '6/8' ? 2 : Number(meter[0]);
}

/** Subdivisión natural del compás: 6/8 se subdivide en tres corcheas. */
export function naturalSubdivision(meter: Meter): Subdivision {
  return meter === '6/8' ? 3 : 2;
}

/** Compás a partir de la fracción del MusicXML; si no es uno de los cuatro, 4/4. */
export function meterFrom(beats: number, beatType: number): Meter {
  const meter = `${beats}/${beatType}`;
  return (METERS as string[]).includes(meter) ? (meter as Meter) : '4/4';
}

export const TAP_RESET_MS = 2000;

/**
 * Tap tempo: promedio de los intervalos entre los últimos toques (máximo 4).
 * Una pausa de más de 2 s empieza la cuenta de nuevo. Devuelve null si faltan toques.
 */
export function tapTempo(taps: number[]): number | null {
  let start = taps.length - 1;
  while (start > 0 && taps[start] - taps[start - 1] <= TAP_RESET_MS && taps.length - start < 4) start--;
  const recent = taps.slice(start);
  if (recent.length < 2) return null;
  const average = (recent[recent.length - 1] - recent[0]) / (recent.length - 1);
  return clampBpm(60000 / average);
}
