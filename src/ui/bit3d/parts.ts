// Qué piezas de Bit se ven en cada nivel (docs/modulos/09-progreso.md, "Evolución de Bit").
// Sin three.js, para poder probarlo y para que el boceto 2D y el 3D digan lo mismo.

export type BitMood = 'normal' | 'sleep';

export type BitParts = {
  /** 1 · Antena con luz */
  antennaLight: boolean;
  /** 2 · Visor con expresiones nuevas (sonrisa y ojos felices al celebrar) */
  expressions: boolean;
  /** 3 · Placas de color en los brazos */
  armPlates: boolean;
  /** 4 · Audífonos con luz */
  headphoneLights: boolean;
  /** 5 · Insignia ♯ brillante */
  badgeGlow: boolean;
  /** 6 · Chaqueta */
  jacket: boolean;
  /** 7 · Botas con luces al ritmo */
  bootLights: boolean;
  /** 8 · Estela holográfica */
  trail: boolean;
  /** 9 · Teclado flotante propio */
  keyboard: boolean;
  /** 10 · Bit v10: versión completa (aro de luz y placas con borde rosa) */
  complete: boolean;
};

/** `level` = unidades completadas (0 a 10). */
export function bitParts(level: number): BitParts {
  const has = (unit: number) => level >= unit;
  return {
    antennaLight: has(1),
    expressions: has(2),
    armPlates: has(3),
    headphoneLights: has(4),
    badgeGlow: has(5),
    jacket: has(6),
    bootLights: has(7),
    trail: has(8),
    keyboard: has(9),
    complete: has(10),
  };
}

const WHITE_KEYS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_KEYS = [1, 3, 6, 8, 10];

/** Tecla del teclado flotante de Bit (una octava: 7 blancas y 5 negras) que se ilumina con una nota MIDI. */
export function floatingKey(midi: number): { white: boolean; index: number } {
  const pitchClass = ((midi % 12) + 12) % 12;
  const white = WHITE_KEYS.indexOf(pitchClass);
  return white >= 0 ? { white: true, index: white } : { white: false, index: BLACK_KEYS.indexOf(pitchClass) };
}

/** Blanca a la izquierda de cada negra (Do#, Re#, Fa#, Sol#, La#), para ponerla entre dos blancas. */
export const BLACK_AFTER_WHITE = [0, 1, 3, 4, 5];
