// Modo exposición (docs/modulos/12-modo-exposicion.md): nueve actividades cortas, en tres niveles, para quien pasa por el puesto.
import type { ScoreEntry } from '../score/library';

export type ExpoLevel = 'principiante' | 'intermedio' | 'dificil';

export type ExpoActivity = {
  id: string;
  level: ExpoLevel;
  /** 1, 2 o 3 dentro de su nivel. */
  number: number;
  title: string;
  scoreId: string;
  /** Solo un tramo de la partitura; sin él, completa. */
  span?: { from: number; to: number };
  /** espera: la nota espera al visitante. tiempo: con metrónomo, a `speed` % del tempo. */
  mode: 'espera' | 'tiempo';
  speed?: number;
  hands: 1 | 2;
};

export const EXPO_LEVELS: { id: ExpoLevel; title: string; detail: string }[] = [
  { id: 'principiante', title: 'Principiante', detail: 'Nunca he tocado. Una mano, sin prisa.' },
  { id: 'intermedio', title: 'Intermedio', detail: 'Ya toqué algo. Más notas, sin prisa.' },
  { id: 'dificil', title: 'Difícil', detail: 'Quiero un reto. Dos manos y metrónomo.' },
];

export const EXPO_ACTIVITIES: ExpoActivity[] = [
  { id: 'p1', level: 'principiante', number: 1, title: 'Cinco notas, de Do a Sol', scoreId: 'u02-l02-escalera', mode: 'espera', hands: 1 },
  { id: 'p2', level: 'principiante', number: 2, title: 'Oda a la alegría: primera mitad', scoreId: 'oda-alegria-facil', span: { from: 1, to: 4 }, mode: 'espera', hands: 1 },
  { id: 'p3', level: 'principiante', number: 3, title: 'Oda a la alegría completa', scoreId: 'oda-alegria-facil', mode: 'espera', hands: 1 },
  { id: 'i1', level: 'intermedio', number: 1, title: 'Para Elisa: el inicio', scoreId: 'para-elisa-inicio', mode: 'espera', hands: 1 },
  { id: 'i2', level: 'intermedio', number: 2, title: 'Minueto en Sol', scoreId: 'minueto-en-sol', mode: 'espera', hands: 1 },
  { id: 'i3', level: 'intermedio', number: 3, title: 'Martinillo a dos manos', scoreId: 'martinillo', mode: 'espera', hands: 2 },
  { id: 'd1', level: 'dificil', number: 1, title: 'El son de Bit', scoreId: 'son-de-bit', mode: 'tiempo', speed: 70, hands: 2 },
  { id: 'd2', level: 'dificil', number: 2, title: 'La despedida de Bit', scoreId: 'despedida-de-bit', mode: 'tiempo', speed: 85, hands: 2 },
  { id: 'd3', level: 'dificil', number: 3, title: 'Canta con Bit', scoreId: 'canta-con-bit', mode: 'tiempo', speed: 100, hands: 2 },
];

/** Lo que Bit dice y se lee antes de empezar. */
export function expoInstructions(activity: ExpoActivity, entry: Pick<ScoreEntry, 'tempo'>): string {
  const hands = activity.hands === 2 ? 'Usa las dos manos. ' : '';
  if (activity.mode === 'espera') {
    return `${hands}Las notas caen hacia las teclas. Toca la tecla que se ilumina: la siguiente te espera, no hay prisa.`;
  }
  const bpm = Math.round((entry.tempo * (activity.speed ?? 100)) / 100);
  return `${hands}Aquí la música no espera. Oirás el conteo del metrónomo, a ${bpm} por minuto, y luego toca cada nota cuando llegue a su tecla.`;
}
