// Colores de las imágenes de las lecciones: los mismos tokens de docs/15-diseno-visual.md, en hexadecimal porque
// VexFlow y los atributos de SVG no leen variables de CSS.
export const TONES = {
  primario: '#b46cff',
  secundario: '#ff4fd8',
  acento: '#42e8ff',
  ok: '#3dffa2',
  tarde: '#ffc23d',
} as const;

export type Tone = keyof typeof TONES;

export const INK = '#ece6ff';
export const MUTED = '#a197c9';
export const STAFF_LINE = 'rgb(236 230 255 / 0.55)';
export const WHITE_KEY = '#e4def5';
export const BLACK_KEY = '#1c1430';
export const KEY_EDGE = '#2d2150';
export const FONT = 'Inter, system-ui, sans-serif';
