// Reglas del metrónomo (docs/modulos/04-metronomo.md). El sonido y el reloj están en src/audio/clock.ts.

export const BPM_MIN = 40;
export const BPM_MAX = 200;

export type Meter = '2/4' | '3/4' | '4/4' | '5/4' | '6/8' | '12/8';
export const METERS: Meter[] = ['2/4', '3/4', '4/4', '5/4', '6/8', '12/8'];

/** 1 = sin subdivisión, 2 = corcheas, 3 = tresillos, 4 = semicorcheas. */
export type Subdivision = 1 | 2 | 3 | 4;

/** Compases compuestos: el pulso es una negra con puntillo dividida en tres corcheas. */
export function isCompound(meter: Meter): boolean {
  return meter === '6/8' || meter === '12/8';
}

export function clampBpm(bpm: number): number {
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
}

/** Pulsos que marca el metrónomo por compás. En 6/8 marca 2 y en 12/8 marca 4 (negras con puntillo). */
export function clicksPerBar(meter: Meter): number {
  if (isCompound(meter)) return Number(meter.split('/')[0]) / 3;
  return Number(meter.split('/')[0]);
}

/** Subdivisión natural del compás: los compuestos se subdividen en tres corcheas. */
export function naturalSubdivision(meter: Meter): Subdivision {
  return isCompound(meter) ? 3 : 2;
}

/** Negras que dura cada pulso del metrónomo: 1.5 en los compuestos, 4 / denominador en los demás. */
export function beatsPerClick(meter: Meter): number {
  return isCompound(meter) ? 1.5 : 4 / Number(meter.split('/')[1]);
}

/** Compás a partir de la fracción del MusicXML; si no es uno de los conocidos, 4/4. */
export function meterFrom(beats: number, beatType: number): Meter {
  const meter = `${beats}/${beatType}`;
  return (METERS as string[]).includes(meter) ? (meter as Meter) : '4/4';
}

export type ClickKind = 'accent' | 'beat' | 'sub';

/** Qué hace cada pulso del compás: acento, pulso normal o silencio. */
export type BeatState = 'accent' | 'beat' | 'mute';

/** Patrón por defecto: acento en el 1 y los demás normales. */
export function defaultPattern(perBar: number): BeatState[] {
  return Array.from({ length: perBar }, (_, i) => (i === 0 ? 'accent' : 'beat'));
}

/** El patrón guardado si corresponde al compás; si no, el de por defecto. */
export function patternFor(saved: BeatState[] | null | undefined, perBar: number): BeatState[] {
  return saved && saved.length === perBar ? saved : defaultPattern(perBar);
}

/** Al tocar un pulso en la pantalla cambia así: acento → normal → silencio → acento. */
export function nextBeatState(state: BeatState): BeatState {
  return state === 'accent' ? 'beat' : state === 'beat' ? 'mute' : 'accent';
}

export type MetronomeSound = 'electronico' | 'madera' | 'claves' | 'cencerro' | 'baquetas' | 'tambor' | 'hihat' | 'campana';

/**
 * Sonidos del metrónomo. En la laptop se sintetizan (src/audio/clock.ts); por el teclado son notas de batería
 * del canal 10 del mapa XG/GM2 del PSR-E383: 33 clic y 34 campana de metrónomo, 31 baquetas, 36 bombo, 37 aro,
 * 42 y 46 hi-hat cerrado y abierto, 53 campana del ride, 56 cencerro, 75 claves, 76 y 77 bloque de madera agudo y grave.
 */
export const METRONOME_SOUNDS: { id: MetronomeSound; name: string; midi: Record<ClickKind, number> }[] = [
  { id: 'electronico', name: 'Electrónico', midi: { accent: 34, beat: 33, sub: 33 } },
  { id: 'madera', name: 'Bloque de madera', midi: { accent: 76, beat: 77, sub: 77 } },
  { id: 'claves', name: 'Claves', midi: { accent: 75, beat: 75, sub: 75 } },
  { id: 'cencerro', name: 'Cencerro', midi: { accent: 56, beat: 56, sub: 56 } },
  { id: 'baquetas', name: 'Baquetas', midi: { accent: 31, beat: 31, sub: 31 } },
  { id: 'tambor', name: 'Bombo y aro', midi: { accent: 36, beat: 37, sub: 42 } },
  { id: 'hihat', name: 'Hi-hat', midi: { accent: 46, beat: 42, sub: 42 } },
  { id: 'campana', name: 'Campana', midi: { accent: 53, beat: 53, sub: 53 } },
];

const CLICK_VELOCITY: Record<ClickKind, number> = { accent: 120, beat: 100, sub: 55 };

/** Nota y fuerza del clic para el teclado, según el sonido y el volumen del metrónomo (0–100). null si está en 0. */
export function clickToMidi(kind: ClickKind, volumePercent: number, sound: MetronomeSound = 'electronico'): { note: number; velocity: number } | null {
  if (volumePercent <= 0) return null;
  const notes = (METRONOME_SOUNDS.find((item) => item.id === sound) ?? METRONOME_SOUNDS[0]).midi;
  return { note: notes[kind], velocity: Math.max(1, Math.round((CLICK_VELOCITY[kind] * Math.min(100, volumePercent)) / 100)) };
}

/** Subida automática: sube `step` BPM cada `every` compases, sin pasar de `target`. */
export type Trainer = { on: boolean; every: number; step: number; target: number };

/** Tempo que toca después de `barsDone` compases completos, empezando en `startBpm`. */
export function trainerBpm(startBpm: number, barsDone: number, trainer: Trainer): number {
  if (!trainer.on || trainer.target <= startBpm) return startBpm;
  return clampBpm(Math.min(trainer.target, startBpm + Math.floor(barsDone / trainer.every) * trainer.step));
}

/** Compases mudos: suenan `play` compases y callan `mute`, en ciclo, para practicar el pulso interno. */
export type SilentBars = { on: boolean; play: number; mute: number };

export function barMuted(bar: number, silent: SilentBars): boolean {
  return silent.on && silent.mute > 0 && bar % (silent.play + silent.mute) >= silent.play;
}

/** La palabra italiana que corresponde al tempo. */
export function tempoMarking(bpm: number): string {
  if (bpm < 60) return 'Largo';
  if (bpm < 66) return 'Larghetto';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 168) return 'Allegro';
  return 'Presto';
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
