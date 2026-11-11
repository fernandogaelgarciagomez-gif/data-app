// Video a partitura (docs/modulos/13-video-a-partitura.md): leer un video de notas que caen (tipo Synthesia).
// Sin pantalla ni <video>: trabaja con cuadros de píxeles, para poder probarlo con videos dibujados en las pruebas.
// La nota sale de la posición de la tecla, no de los letreros del video: da igual si dice Do-Re-Mi o C-D-E.
import type { HeardNote } from '../mp3/arrange';

/** Un cuadro del video, como el ImageData del navegador (RGBA). */
export type Frame = { width: number; height: number; data: Uint8ClampedArray };

/** Una tecla del teclado dibujado: dónde mirar su color y qué nota es (0 = Do, 1 = Do#, …). */
export type VideoKey = { x: number; y: number; halfWidth: number; black: boolean; pitchClass: number; midi: number };

export type Keyboard = {
  /** Franja de las teclas negras: de `top` a `blackBottom`; el teclado sigue hacia abajo con las blancas. */
  top: number;
  blackBottom: number;
  keys: VideoKey[];
  /** Ancho de una tecla blanca, en píxeles del cuadro. */
  whiteWidth: number;
  /** Qué tan seguro es que esto sea el teclado (más es mejor). */
  score: number;
  /** A cuántos píxeles encima del teclado se leen los bloques (`tuneFallRows`); sin esto, justo encima. */
  fallGap?: number;
  /** Los bloques tienen color: lo blanco o gris que pase encima (destellos, chispas, letreros) no es una nota. */
  colorBlocks?: boolean;
  /** Los bloques son blancos o grises: lo que no es fondo cuenta aunque no tenga color. */
  plainBlocks?: boolean;
  /** Los bloques son de un color apagado (un azul tenue sobre una imagen): en lo oscuro basta menos color para ser bloque. */
  dullBlocks?: boolean;
};

const NOTE_OF_WHITE = [0, 2, 4, 5, 7, 9, 11];
const luminance = (data: Uint8ClampedArray, i: number) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

// ---------- Fondo ----------

/** Con al menos esta parte de los cuadros sin color en un píxel, su fondo sale solo de esos cuadros. */
const MIN_PLAIN_BACKGROUND = 0.25;

/**
 * Cuadro "sin notas": la mediana de cada píxel en varios cuadros. Quita los bloques que caen y las teclas encendidas.
 * Si una nota suena más de la mitad del tiempo (un bajo largo, un acorde que se repite), la mediana sería el color del
 * bloque y el bloque se confundiría con el fondo. Por eso, si en un píxel una buena parte de los cuadros no tiene
 * color (fondo negro o gris, teclas blancas o negras), la mediana sale solo de esos. Un logo de color quieto sigue igual.
 */
export function medianFrame(frames: Frame[]): Frame {
  const { width, height } = frames[0];
  const data = new Uint8ClampedArray(width * height * 4);
  const n = frames.length;
  const plain = new Uint8Array(n);
  const values = new Uint8Array(n);
  for (let i = 0; i < data.length; i += 4) {
    let plainCount = 0;
    for (let f = 0; f < n; f++) {
      plain[f] = isPlain(frames[f].data, i) ? 1 : 0;
      plainCount += plain[f];
    }
    const onlyPlain = plainCount < n && plainCount >= Math.max(1, n * MIN_PLAIN_BACKGROUND);
    for (let c = 0; c < 3; c++) {
      let count = 0;
      for (let f = 0; f < n; f++) if (!onlyPlain || plain[f]) values[count++] = frames[f].data[i + c];
      const used = values.subarray(0, count).sort();
      data[i + c] = used[Math.floor(count / 2)];
    }
    data[i + 3] = 255;
  }
  restoreRowBackground(frames, data, width, height);
  return { width, height, data };
}

/** Cuadros en los que un píxel debe verse como el resto de su fila para tomar ese color como su fondo. */
const MIN_ROW_BACKGROUND_SAMPLES = 2;

/**
 * Una tecla que suena casi todo el video deja su color como fondo aunque sobre la mediana de lo que no tiene color (o el
 * fondo sí tiene color). El fondo de una fila es casi igual en todo el ancho: si un píxel quedó de color, pero en
 * algunos cuadros se vio como el resto de su fila, su fondo real es ese. Lo que nunca se ve así (un logo fijo) no cambia.
 */
function restoreRowBackground(frames: Frame[], data: Uint8ClampedArray, width: number, height: number): void {
  const n = frames.length;
  const line = new Uint8Array(width);
  const values = new Uint8Array(n);
  const row = [0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let c = 0; c < 3; c++) {
      for (let x = 0; x < width; x++) line[x] = data[(y * width + x) * 4 + c];
      row[c] = line.sort()[Math.floor(width / 2)];
    }
    const nearRow = (pixels: Uint8ClampedArray, i: number) => Math.hypot(pixels[i] - row[0], pixels[i + 1] - row[1], pixels[i + 2] - row[2]) < BLOCK_DISTANCE;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // Lo gris u oscuro de una fila clara es su propio dibujo; un bloque blanco en una fila oscura, no
      const dimmerPlain = isPlain(data, i) && luminance(data, i) <= 0.299 * row[0] + 0.587 * row[1] + 0.114 * row[2];
      if (dimmerPlain || nearRow(data, i)) continue;
      const matching = frames.filter((frame) => nearRow(frame.data, i));
      if (matching.length < MIN_ROW_BACKGROUND_SAMPLES) continue;
      for (let c = 0; c < 3; c++) {
        matching.forEach((frame, f) => (values[f] = frame.data[i + c]));
        data[i + c] = values.subarray(0, matching.length).sort()[Math.floor(matching.length / 2)];
      }
    }
  }
}

/** Cuánto cambia cada fila del video respecto al fondo (promedio por píxel): donde caen las notas cambia mucho. */
export function rowActivity(frames: Frame[], background: Frame): Float32Array {
  const { width, height } = background;
  const activity = new Float32Array(height);
  for (const frame of frames) {
    for (let y = 0; y < height; y++) {
      let sum = 0;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        sum += Math.abs(frame.data[i] - background.data[i]) + Math.abs(frame.data[i + 1] - background.data[i + 1]) + Math.abs(frame.data[i + 2] - background.data[i + 2]);
      }
      activity[y] += sum / width / frames.length;
    }
  }
  return activity;
}

// ---------- Teclado ----------

type Run = { start: number; end: number };
const center = (run: Run) => (run.start + run.end) / 2;

/**
 * Las teclas negras de una fila, si la fila cruza un teclado: tramos oscuros entre tramos claros, con huecos
 * cortos (dentro de un grupo) y largos (Mi–Fa y Si–Do), en grupos de 2 y 3 que se alternan.
 */
export function blackKeysInRow(frame: Frame, y: number): { keys: Run[]; groups: number[][]; whiteWidth: number } | null {
  const { width, data } = frame;
  const row = new Float32Array(width);
  for (let x = 0; x < width; x++) row[x] = luminance(data, (y * width + x) * 4);
  const sorted = Float32Array.from(row).sort();
  const low = sorted[Math.floor(width * 0.1)];
  const high = sorted[Math.floor(width * 0.9)];
  if (high - low < 80 || high < 150) return null;
  const middle = (low + high) / 2;

  const dark: Run[] = [];
  let start = -1;
  for (let x = 0; x <= width; x++) {
    const isDark = x < width && row[x] < middle;
    if (isDark && start < 0) start = x;
    if (!isDark && start >= 0) {
      // Los que tocan la orilla pueden estar cortados: no sirven para medir
      if (start > 0 && x < width) dark.push({ start, end: x });
      start = -1;
    }
  }
  if (dark.length < 5) return null;

  const widths = dark.map((run) => run.end - run.start).sort((a, b) => a - b);
  const typical = widths[Math.floor(widths.length / 2)];
  if (typical < 2) return null;
  // Teclas negras de ancho parecido; las rayitas entre teclas blancas son mucho más delgadas que un hueco
  const keys = dark.filter((run) => Math.abs(run.end - run.start - typical) <= Math.max(2, typical * 0.35));
  if (keys.length < 5) return null;

  const gaps = keys.slice(1).map((run, i) => center(run) - center(keys[i]));
  const shortest = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.2)];
  if (typical > shortest * 0.85 || typical < shortest * 0.3) return null;

  const groups: number[][] = [[0]];
  for (let i = 0; i < gaps.length; i++) {
    const ratio = gaps[i] / shortest;
    if (ratio < 1.4) groups[groups.length - 1].push(i + 1);
    else if (ratio < 2.6) groups.push([i + 1]);
    else return null; // falta una tecla: no es un teclado limpio
  }
  // Los grupos de en medio son de 2 y 3, alternados; los de las orillas pueden estar cortados
  const sizes = groups.map((group) => group.length);
  const inner = sizes.slice(1, -1);
  if (inner.length === 0 || inner.some((size) => size !== 2 && size !== 3)) return null;
  for (let i = 1; i < inner.length; i++) if (inner[i] === inner[i - 1]) return null;
  if (sizes[0] > 3 || sizes[sizes.length - 1] > 3) return null;

  // Una octava mide 7 blancas y tiene 3 huecos cortos y 2 largos. Las negras no quedan justo en la raya entre
  // blancas (en muchos teclados el hueco largo es 1.5 veces el corto, no 2), así que el ancho sale de la octava.
  const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const shortGap = median(gaps.filter((gap) => gap / shortest < 1.4));
  const longGaps = gaps.filter((gap) => gap / shortest >= 1.4);
  if (longGaps.length === 0) return null;
  const whiteWidth = (3 * shortGap + 2 * median(longGaps)) / 7;
  return { keys, groups, whiteWidth };
}

/** Las notas de cada grupo de teclas negras: los grupos de 2 son Do# y Re#; los de 3, Fa#, Sol# y La#. */
function groupPitches(groups: number[][]): number[][] {
  const sizes = groups.map((group) => group.length);
  // El primer grupo completo de en medio dice cómo se alternan
  const firstInnerIsTwo = sizes[1] === 2;
  return groups.map((group, index) => {
    const isTwo = (index % 2 === 1) === firstInnerIsTwo;
    const full = isTwo ? [1, 3] : [6, 8, 10];
    // Un grupo cortado en la orilla izquierda conserva sus últimas teclas; en la derecha, las primeras
    return index === 0 ? full.slice(full.length - group.length) : full.slice(0, group.length);
  });
}

/** Do más cercano al centro del teclado = Do central (Do4), salvo que se vea un teclado completo de tamaño conocido. */
function octaveBase(keys: Omit<VideoKey, 'midi'>[], width: number): Map<object, number> {
  const ordered = [...keys].sort((a, b) => a.x - b.x);
  // Número de octava relativo: sube en cada Do
  let octave = 0;
  const relative = ordered.map((key, index) => {
    if (index > 0 && key.pitchClass < ordered[index - 1].pitchClass) octave++;
    return octave * 12 + key.pitchClass;
  });
  const whites = ordered.filter((key) => !key.black);
  const first = ordered[0];
  // Teclados completos: 88 (La0–Do8), 76 (Mi1–Sol7), 61 (Do2–Do7), 49 (Do2–Do6)
  const KNOWN: { whites: number; firstClass: number; firstMidi: number }[] = [
    { whites: 52, firstClass: 9, firstMidi: 21 },
    { whites: 45, firstClass: 4, firstMidi: 28 },
    { whites: 36, firstClass: 0, firstMidi: 36 },
    { whites: 29, firstClass: 0, firstMidi: 36 },
  ];
  const known = KNOWN.find((item) => item.whites === whites.length && item.firstClass === first.pitchClass);
  let offset: number;
  if (known) offset = known.firstMidi - relative[0];
  else {
    const cs = ordered.map((key, index) => ({ key, index })).filter(({ key }) => key.pitchClass === 0);
    // Sin ningún Do a la vista (teclado muy cortado), la primera tecla queda en la octava central
    offset = cs.length
      ? 60 - relative[cs.reduce((best, item) => (Math.abs(item.key.x - width / 2) < Math.abs(best.key.x - width / 2) ? item : best)).index]
      : 60 - (relative[0] - first.pitchClass);
  }
  return new Map(ordered.map((key, index) => [key, relative[index] + offset]));
}

/** Arma las teclas (negras y blancas) de un teclado a partir de las negras de una fila. */
function buildKeys(frame: Frame, top: number, blackBottom: number, found: NonNullable<ReturnType<typeof blackKeysInRow>>): VideoKey[] {
  const { keys, groups, whiteWidth } = found;
  const pitches = groupPitches(groups);
  const blackY = Math.round(top + (blackBottom - top) * 0.55);
  // Las blancas se miran justo debajo de las negras, antes de los letreros que traen algunos videos
  const whiteY = Math.min(frame.height - 1, Math.round(blackBottom + Math.max(2, (blackBottom - top) * 0.15)));
  const keyList: Omit<VideoKey, 'midi'>[] = [];
  const boundaries: { x: number; rightPitch: number }[] = [];

  groups.forEach((group, g) => {
    group.forEach((keyIndex, k) => {
      const run = keys[keyIndex];
      const pitchClass = pitches[g][k];
      keyList.push({ x: center(run), y: blackY, halfWidth: Math.max(1, (run.end - run.start) * 0.3), black: true, pitchClass });
      // La negra parte en dos a sus vecinas blancas: Do#5 está entre Do y Re
      boundaries.push({ x: center(run), rightPitch: pitchClass + 1 });
    });
    // Entre grupos hay dos blancas (Mi–Fa o Si–Do) y la raya entre ellas queda a la mitad del hueco
    if (g < groups.length - 1) {
      const left = keys[group[group.length - 1]];
      const right = keys[groups[g + 1][0]];
      const rightPitch = pitches[g + 1][0] === 1 ? 0 : 5;
      boundaries.push({ x: (center(left) + center(right)) / 2, rightPitch });
    }
  });
  boundaries.sort((a, b) => a.x - b.x);

  const half = Math.max(1, whiteWidth * 0.25);
  // Blancas entre dos rayas
  for (let i = 0; i < boundaries.length - 1; i++) {
    keyList.push({ x: (boundaries[i].x + boundaries[i + 1].x) / 2, y: whiteY, halfWidth: half, black: false, pitchClass: boundaries[i].rightPitch % 12 });
  }
  // Blancas de las orillas, mientras quepan en el cuadro
  const leftmost = boundaries[0];
  let pitch = NOTE_OF_WHITE.indexOf(leftmost.rightPitch % 12);
  for (let x = leftmost.x - whiteWidth / 2; x - half >= 0; x -= whiteWidth) {
    pitch = (pitch + 6) % 7;
    keyList.push({ x, y: whiteY, halfWidth: half, black: false, pitchClass: NOTE_OF_WHITE[pitch] });
  }
  const rightmost = boundaries[boundaries.length - 1];
  pitch = NOTE_OF_WHITE.indexOf(rightmost.rightPitch % 12);
  for (let x = rightmost.x + whiteWidth / 2; x + half < frame.width; x += whiteWidth) {
    keyList.push({ x, y: whiteY, halfWidth: half, black: false, pitchClass: NOTE_OF_WHITE[pitch] });
    pitch = (pitch + 1) % 7;
  }

  const midis = octaveBase(keyList, frame.width);
  return keyList.map((key) => ({ ...key, midi: midis.get(key)! })).sort((a, b) => a.x - b.x);
}

/**
 * Busca teclados en el fondo del video: franjas de filas donde se ven las teclas negras en grupos de 2 y 3.
 * Si hay varios (por ejemplo, el dibujado y el de la cámara), el primero es el que tiene más movimiento justo
 * encima, que es donde caen las notas.
 */
export function findKeyboards(background: Frame, activity?: Float32Array): Keyboard[] {
  const found: { y: number; result: NonNullable<ReturnType<typeof blackKeysInRow>> }[] = [];
  for (let y = 0; y < background.height; y++) {
    const result = blackKeysInRow(background, y);
    if (result) found.push({ y, result });
  }
  // Filas seguidas con las mismas teclas = una franja
  const bands: (typeof found)[] = [];
  for (const item of found) {
    const band = bands[bands.length - 1];
    const last = band?.[band.length - 1];
    const same =
      last &&
      item.y - last.y <= 2 &&
      item.result.keys.length === last.result.keys.length &&
      Math.abs(center(item.result.keys[0]) - center(last.result.keys[0])) <= last.result.whiteWidth * 0.3;
    if (same) band.push(item);
    else bands.push([item]);
  }

  const keyboards: Keyboard[] = [];
  for (const band of bands) {
    const whiteWidth = band[0].result.whiteWidth;
    const middle = band[Math.floor(band.length / 2)];
    // La franja sigue hacia arriba y hacia abajo mientras se vean las mismas negras: en un teclado con sombras o en 3D
    // hay filas donde el gris de las blancas confunde la búsqueda fila por fila, y el teclado quedaría más corto
    let top = band[0].y;
    let blackBottom = band[band.length - 1].y;
    while (top > 0 && sameBlackKeys(background, top - 1, middle.result.keys)) top--;
    while (blackBottom < background.height - 1 && sameBlackKeys(background, blackBottom + 1, middle.result.keys)) blackBottom++;
    const height = blackBottom - top + 1;
    // Una tecla negra es más alta que ancha
    if (height < whiteWidth * 0.8) continue;
    // Dos franjas del mismo teclado (partido por unas filas confusas) dan el mismo resultado: basta una
    if (keyboards.some((other) => other.top === top && other.blackBottom === blackBottom)) continue;
    const keys = buildKeys(background, top, blackBottom, middle.result);
    let above = 0;
    if (activity) {
      const from = Math.max(0, Math.round(top - height * 1.5));
      for (let y = from; y < top - 1; y++) above += activity[y];
      above /= Math.max(1, top - 1 - from);
    }
    // Un teclado dibujado tiene todas las negras del mismo ancho; el de una cámara, no (perspectiva y luz)
    const widths = middle.result.keys.map((run) => run.end - run.start);
    const mean = widths.reduce((sum, value) => sum + value, 0) / widths.length;
    const spread = Math.sqrt(widths.reduce((sum, value) => sum + (value - mean) ** 2, 0) / widths.length) / mean;
    const regular = 1 / (1 + (spread / 0.06) ** 2);
    keyboards.push({ top, blackBottom, keys, whiteWidth, score: (1 + above) * regular });
  }
  return keyboards.sort((a, b) => b.score - a.score);
}

/** Con más de esta parte de la franja de las teclas negras cambiada, en ese cuadro no se ve el teclado. */
const KEYBOARD_HIDDEN = 0.4;

/**
 * ¿Se ve el teclado en este cuadro? En la intro, el final o una transición no: lo que cambia ahí no son notas, y esos
 * cuadros no deben contar para buscar dónde caen los bloques ni de qué color son. Se mira la franja de las teclas
 * negras: unas teclas encendidas la cambian poco; otra escena, casi toda.
 */
export function keyboardVisible(frame: Frame, background: Frame, keyboard: Keyboard): boolean {
  const { width } = frame;
  const first = keyboard.keys[0];
  const last = keyboard.keys[keyboard.keys.length - 1];
  const x0 = Math.max(0, Math.round(first.x - first.halfWidth));
  const x1 = Math.min(width - 1, Math.round(last.x + last.halfWidth));
  const height = keyboard.blackBottom - keyboard.top;
  let changed = 0;
  let total = 0;
  for (const part of [0.25, 0.5, 0.75]) {
    const y = Math.round(keyboard.top + height * part);
    for (let x = x0; x <= x1; x++) {
      const i = (y * width + x) * 4;
      total++;
      if (Math.abs(luminance(frame.data, i) - luminance(background.data, i)) > 60) changed++;
    }
  }
  return changed <= total * KEYBOARD_HIDDEN;
}

/** Cuánto más oscura debe verse una tecla negra que las blancas de sus lados. */
const BLACK_KEY_CONTRAST = 40;

/** ¿Se ven en esta fila las teclas negras `keys` (de otra fila del mismo teclado)? Casi todas, más oscuras que sus lados. */
function sameBlackKeys(frame: Frame, y: number, keys: Run[]): boolean {
  const { width, data } = frame;
  const at = (x: number) => luminance(data, (y * width + Math.max(0, Math.min(width - 1, Math.round(x)))) * 4);
  let dark = 0;
  for (const run of keys) {
    const size = run.end - run.start;
    // Las blancas se miran pegadas a la negra, a medio ancho de negra de su orilla
    if (at(center(run)) + BLACK_KEY_CONTRAST < Math.min(at(run.start - size * 0.5), at(run.end - 1 + size * 0.5))) dark++;
  }
  return dark >= keys.length * 0.85;
}

/**
 * Qué parte de las filas `top` a `bottom` es distinta entre dos cuadros (uno puede ser el fondo). Se mira uno de cada
 * dos píxeles. Los bloques que caen tapan poco de lo que hay encima del teclado; si cambia casi todo, cambió el fondo.
 */
export function changedShare(frame: Frame, other: Frame, top: number, bottom: number): number {
  const { width } = frame;
  let changed = 0;
  let total = 0;
  for (let y = Math.max(0, top); y <= Math.min(frame.height - 1, bottom); y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = (y * width + x) * 4;
      total++;
      if (Math.hypot(frame.data[i] - other.data[i], frame.data[i + 1] - other.data[i + 1], frame.data[i + 2] - other.data[i + 2]) >= BLOCK_DISTANCE) changed++;
    }
  }
  return total > 0 ? changed / total : 0;
}

/** Recorre el teclado por octavas (el video no dice cuál es el Do central). */
export function shiftOctave(keyboard: Keyboard, octaves: number): Keyboard {
  return { ...keyboard, keys: keyboard.keys.map((key) => ({ ...key, midi: key.midi + 12 * octaves })) };
}

// ---------- Lectura de cada cuadro ----------

/** El color promedio de cada tecla en un cuadro (RGB seguidos). */
export function keyColors(frame: Frame, keys: VideoKey[]): Uint8Array {
  const out = new Uint8Array(keys.length * 3);
  keys.forEach((key, k) => {
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    const x0 = Math.max(0, Math.round(key.x - key.halfWidth));
    const x1 = Math.min(frame.width - 1, Math.round(key.x + key.halfWidth));
    for (let y = Math.max(0, key.y - 1); y <= Math.min(frame.height - 1, key.y + 1); y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * frame.width + x) * 4;
        r += frame.data[i];
        g += frame.data[i + 1];
        b += frame.data[i + 2];
        count++;
      }
    }
    out[k * 3] = r / count;
    out[k * 3 + 1] = g / count;
    out[k * 3 + 2] = b / count;
  });
  return out;
}

const defaultFallGap = (keyboard: Keyboard) => Math.max(3, Math.round((keyboard.blackBottom - keyboard.top) * 0.08));

/** Filas encima del teclado por donde pasan los bloques que caen. */
export function fallRows(keyboard: Keyboard): number[] {
  const gap = keyboard.fallGap ?? defaultFallGap(keyboard);
  return [keyboard.top - gap, keyboard.top - gap - 2, keyboard.top - gap - 4].filter((y) => y >= 0);
}

const BLOCK_DISTANCE = 60;
/** Un píxel con color claro sobre un fondo sin color es bloque desde esta distancia, aunque en luz se parezcan. */
const COLOR_DISTANCE = 35;
/** Menos que esto entre el canal más alto y el más bajo: el fondo ahí no tiene color. */
const FLAT_BACKGROUND = 30;
/** Lo mismo cuando los bloques son de un color apagado (`dullBlocks`). */
const DULL_DISTANCE = 40;
/** Menos que esto entre el canal más alto y el más bajo es blanco o gris: un destello, no un bloque de color. */
const PLAIN_SATURATION = 60;
/** Una fila sirve para leer bloques si a lo más esta parte de lo que cambia en ella es blanco o gris. */
const MAX_PLAIN_SHARE = 0.35;
/** Si esta parte de lo que cambia encima del teclado no tiene color, los bloques son blancos o grises. */
const MIN_PLAIN_BLOCKS = 0.7;
/** Con bloques sin color: el percentil de luz que representa a los bloques del cuadro, y debajo de qué parte de él es halo. */
const PLAIN_LEVEL = 0.75;
const PLAIN_HALO = 0.7;

const saturation = (data: Uint8ClampedArray, i: number) => Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);

/** Blanco o gris: menos de `PLAIN_SATURATION` entre el canal más alto y el más bajo. */
const isPlain = (data: Uint8ClampedArray, i: number) =>
  Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) < PLAIN_SATURATION;

/**
 * Para decidir de qué color son los bloques de un video: en lo oscuro basta menos diferencia entre canales para que
 * sea color (una cuarta parte del más alto). Un azul apagado sobre una imagen de fondo sigue siendo azul. No sirve
 * para leer cada cuadro: ahí las chispas tenues pasarían por bloques.
 */
const isDull = (data: Uint8ClampedArray, i: number) => {
  const max = Math.max(data[i], data[i + 1], data[i + 2]);
  return max - Math.min(data[i], data[i + 1], data[i + 2]) < Math.min(PLAIN_SATURATION, Math.max(25, max * 0.25));
};

/**
 * Elige a qué altura leer los bloques. Muchos videos dibujan un destello blanco justo encima de la tecla que suena,
 * más ancho que la tecla: leído ahí, marca también a las vecinas. Se busca, desde el teclado hacia arriba, la primera
 * franja donde lo que cambia es sobre todo color (los bloques) y no blanco (el destello). Si los bloques son
 * blancos o no hay destello, se queda justo encima del teclado, como antes.
 */
export function tuneFallRows(keyboard: Keyboard, samples: Frame[], background: Frame): Keyboard {
  const { width, data: base } = background;
  const nearest = defaultFallGap(keyboard);
  const farthest = Math.min(keyboard.top - 5, Math.round((keyboard.blackBottom - keyboard.top) * 1.2));
  const changed: number[] = [];
  const plain: number[] = [];
  const dull: number[] = [];
  for (let gap = 0; gap <= farthest + 4; gap++) {
    let all = 0;
    let white = 0;
    let faint = 0;
    const y = keyboard.top - gap;
    if (gap >= nearest && y >= 0) {
      for (const frame of samples) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          if (Math.hypot(frame.data[i] - base[i], frame.data[i + 1] - base[i + 1], frame.data[i + 2] - base[i + 2]) < BLOCK_DISTANCE) continue;
          all++;
          if (isPlain(frame.data, i)) white++;
          if (isDull(frame.data, i)) faint++;
        }
      }
    }
    changed.push(all);
    plain.push(white);
    dull.push(faint);
  }
  // Primero con la regla de siempre; si así no hay franja de color, con la de colores apagados
  for (const [colorless, dullBlocks] of [
    [plain, false],
    [dull, true],
  ] as const) {
    // Se compara con la fila donde pasa más color (los bloques), no con la del destello, que cambia mucho más
    const colored = changed.map((all, gap) => all - colorless[gap]);
    const busiest = Math.max(1, ...colored);
    const share = (gap: number) => colorless[gap] / Math.max(1, changed[gap]);
    const usable = (gap: number) => colored[gap] >= busiest * 0.25 && share(gap) <= MAX_PLAIN_SHARE;
    for (let gap = nearest; gap <= farthest; gap++) {
      if (usable(gap) && usable(gap + 2) && usable(gap + 4)) return { ...keyboard, fallGap: gap, colorBlocks: true, ...(dullBlocks ? { dullBlocks } : {}) };
    }
  }
  const total = changed.reduce((sum, value) => sum + value, 0);
  const totalPlain = plain.reduce((sum, value) => sum + value, 0);
  return total > 0 && totalPlain / total >= MIN_PLAIN_BLOCKS ? { ...keyboard, plainBlocks: true } : keyboard;
}

/**
 * Qué teclas tienen un bloque encima en este cuadro. Se buscan tramos de color distinto al fondo en la fila de
 * encima del teclado y cada tramo va a la tecla más cercana a su centro (uno muy ancho son varias blancas
 * juntas). Así un bloque de una blanca no marca también la negra de al lado, y el letrero del bloque no lo parte.
 */
export function blocksOverKeys(frame: Frame, background: Frame, keyboard: Keyboard): Uint8Array {
  const { width } = frame;
  const covered = new Uint8Array(width);
  for (const y of fallRows(keyboard)) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const distance = Math.hypot(frame.data[i] - background.data[i], frame.data[i + 1] - background.data[i + 1], frame.data[i + 2] - background.data[i + 2]);
      if (distance >= BLOCK_DISTANCE && !(keyboard.colorBlocks && (keyboard.dullBlocks ? isDull : isPlain)(frame.data, i))) covered[x] = 1;
    }
  }
  const out = new Uint8Array(keyboard.keys.length);
  const bridge = keyboard.whiteWidth * 0.35;
  const runs: Run[] = [];
  for (let x = 0; x < width; x++) {
    if (!covered[x]) continue;
    const last = runs[runs.length - 1];
    if (last && x - last.end <= bridge) last.end = x + 1;
    else runs.push({ start: x, end: x + 1 });
  }
  for (const run of runs) {
    const size = run.end - run.start;
    if (size < keyboard.whiteWidth * 0.3) continue; // ruido o una chispa
    const count = Math.max(1, Math.round(size / keyboard.whiteWidth));
    for (let part = 0; part < count; part++) {
      const x = run.start + (size * (part + 0.5)) / count;
      let best = 0;
      keyboard.keys.forEach((key, k) => {
        if (Math.abs(key.x - x) < Math.abs(keyboard.keys[best].x - x)) best = k;
      });
      out[best] = 1;
    }
  }
  return out;
}

/** Lo que se lee de un cuadro para un teclado: el color de cada tecla y si tiene un bloque encima. */
export type FrameReading = { colors: Uint8Array; blocks: Uint8Array };

export function readFrame(frame: Frame, background: Frame, keyboard: Keyboard): FrameReading {
  return { colors: keyColors(frame, keyboard.keys), blocks: blocksOverKeys(frame, background, keyboard) };
}

// ---------- De los cuadros a notas ----------

const ON_DISTANCE = 70;
const OFF_DISTANCE = 45;
/** Si más de esta parte de las teclas cambia a la vez, es un corte de escena (intro, final), no música. */
const SCENE_CHANGE = 0.4;
/** Un bloque y una tecla encendida a menos de esto son la misma nota. */
const SAME_NOTE_SECONDS = 0.3;
/** Un bloque que pasa en un solo cuadro es la orilla de otro bloque o un brillo, no una nota. */
const MIN_BLOCK_FRAMES = 2;
/** Una tecla encendida menos que esto y sin bloque encima es el brillo de la vecina, no una nota. */
const MIN_PRESS_FRAMES = 3;

type Span = { key: number; start: number; end: number };

function spans(active: boolean[][], keys: number): Span[] {
  const out: Span[] = [];
  for (let k = 0; k < keys; k++) {
    let start = -1;
    for (let f = 0; f <= active.length; f++) {
      const on = f < active.length && active[f][k];
      if (on && start < 0) start = f;
      if (!on && start >= 0) {
        out.push({ key: k, start, end: f });
        start = -1;
      }
    }
  }
  return out;
}

/** Tecla encendida: su color se aleja del de reposo (la mediana de sus cuadros menos coloridos). */
function litFrames(readings: FrameReading[], keys: VideoKey[]): boolean[][] {
  const lit = readings.map(() => new Array<boolean>(keys.length).fill(false));
  keys.forEach((_, k) => {
    const samples = readings.map(({ colors }) => [colors[k * 3], colors[k * 3 + 1], colors[k * 3 + 2]]);
    const saturation = (rgb: number[]) => Math.max(...rgb) - Math.min(...rgb);
    const calm = [...samples].sort((a, b) => saturation(a) - saturation(b)).slice(0, Math.max(1, Math.ceil(samples.length / 2)));
    const rest = [0, 1, 2].map((channel) => {
      const values = calm.map((rgb) => rgb[channel]).sort((a, b) => a - b);
      return values[Math.floor(values.length / 2)];
    });
    let on = false;
    samples.forEach((rgb, f) => {
      const distance = Math.hypot(rgb[0] - rest[0], rgb[1] - rest[1], rgb[2] - rest[2]);
      on = on ? distance >= OFF_DISTANCE : distance >= ON_DISTANCE;
      lit[f][k] = on;
    });
  });
  return lit;
}

/**
 * De lo leído en cada cuadro a notas. Hay dos pistas: la tecla se enciende (el momento exacto, pero hay videos que
 * no encienden todas) y el bloque pasa justo encima del teclado (no falla, pero llega un poco antes). Se juntan:
 * cuando las dos ven la misma nota manda la tecla, y los bloques sueltos se corren lo que suelen adelantarse.
 */
export function detectNotes(readings: FrameReading[], keys: VideoKey[], fps: number): HeardNote[] {
  if (readings.length === 0) return [];
  const lit = litFrames(readings, keys);
  const blocks = readings.map(({ blocks: over }) => Array.from(over, (value) => value === 1));
  // Cortes de escena: esos cuadros (y sus vecinos) no cuentan
  const crowded = (row: boolean[]) => row.filter(Boolean).length > keys.length * SCENE_CHANGE;
  const scene = readings.map((_, f) => crowded(lit[f]) || crowded(blocks[f]));
  const near = (f: number) => Boolean(scene[f] || scene[f - 1] || scene[f + 1]);
  const clean = (rows: boolean[][]) =>
    spans(
      rows.map((row, f) => (scene[f] ? row.map(() => false) : row)),
      keys.length,
    ).filter((span) => !near(span.start - 1) && !near(span.end));
  const pressed = clean(lit);
  const falling = clean(blocks).filter((span) => span.end - span.start >= MIN_BLOCK_FRAMES);

  const tolerance = SAME_NOTE_SECONDS * fps;
  const lag = typicalLag(pressed, falling, fps);
  // Una tecla que se ve encendida en un cuadro se encendió en algún momento desde el cuadro anterior: en promedio, medio
  // cuadro antes
  const note = (key: number, start: number, frames: number): HeardNote => ({
    start: Math.max(0, start - 0.5) / fps,
    duration: Math.max(1, frames) / fps,
    midi: keys[key].midi,
    amplitude: 1,
  });

  const used = new Set<Span>();
  const notes: HeardNote[] = [];
  for (const press of pressed) {
    const mine = falling
      .filter((block) => block.key === press.key && !used.has(block) && block.start + lag >= press.start - tolerance && block.start + lag < press.end)
      .sort((a, b) => a.start - b.start);
    mine.forEach((block) => used.add(block));
    const first = mine.find((block) => block.start + lag <= press.start + tolerance);
    // Un destello que alcanza a la tecla de al lado la enciende un instante, sin bloque encima: no es una nota
    if (mine.length === 0 && press.end - press.start < MIN_PRESS_FRAMES && falling.length > 0) continue;
    // Una tecla que repite la misma nota puede quedarse encendida: cada bloque que llega después es otra nota
    const repeats = mine.filter((block) => block.start + lag > press.start + tolerance);
    const starts = [press.start, ...repeats.map((block) => block.start + lag)];
    const blocksOf = [first, ...repeats];
    starts.forEach((start, i) => {
      const block = blocksOf[i];
      const blockFrames = block ? block.end - block.start : 0;
      const last = i === starts.length - 1;
      // La duración: lo que dure más, la tecla encendida o el bloque (hay videos que encienden la tecla solo un
      // instante); si la nota se repite, hasta que llega la siguiente
      const frames = last ? Math.max(press.end - start, blockFrames) : Math.min(starts[i + 1] - start, blockFrames || starts[i + 1] - start);
      notes.push(note(press.key, start, frames));
    });
  }
  for (const block of falling) if (!used.has(block)) notes.push(note(block.key, block.start + lag, block.end - block.start));
  return notes.sort((a, b) => a.start - b.start || a.midi - b.midi);
}

/**
 * Cuánto se adelanta un bloque a su tecla, en cuadros: la diferencia más común entre una tecla que se enciende y un
 * bloque de esa misma tecla que pasó poco antes o poco después. Depende de a qué altura se leen los bloques.
 */
function typicalLag(pressed: Span[], falling: Span[], fps: number): number {
  const window = Math.round(fps);
  const counts = new Map<number, number>();
  for (const press of pressed) {
    for (const block of falling) {
      const lag = press.start - block.start;
      if (block.key === press.key && Math.abs(lag) <= window) counts.set(lag, (counts.get(lag) ?? 0) + 1);
    }
  }
  // Se suman los vecinos para que un cuadro de diferencia no parta el pico en dos
  let best = 0;
  let bestCount = 0;
  for (const lag of counts.keys()) {
    const count = (counts.get(lag - 1) ?? 0) + 2 * (counts.get(lag) ?? 0) + (counts.get(lag + 1) ?? 0);
    if (count > bestCount || (count === bestCount && Math.abs(lag) < Math.abs(best))) {
      best = lag;
      bestCount = count;
    }
  }
  return best;
}

// ---------- Lectura por la zona de caída ----------
//
// La forma más precisa cuando los bloques tienen color: en cada cuadro se ve cada bloque completo, con su largo, su
// color y el hueco que lo separa del siguiente. Como caen a velocidad constante, la orilla de abajo de un bloque dice
// cuándo llegará al teclado (empieza la nota) y la de arriba cuándo termina. Cada bloque se ve en muchos cuadros y sus
// estimaciones se juntan; las de una letra, un logo que no cae o un cuadro donde dos bloques se ven pegados, no.

/** Filas encima del teclado donde caen los bloques, de `top` a `bottom` (incluida), sin el destello. */
export type FallZone = { top: number; bottom: number };

/** Un bloque visto en un cuadro: filas dentro de la zona (0 = la de arriba) y su tono de color (0–360). */
export type ZoneBlock = { key: number; top: number; bottom: number; hue: number };

/** Letras y brillos claros dentro de un bloque de color cuentan como parte del bloque. */
const BRIGHT = 150;
/** Una fila más oscura que esta parte de lo más claro que tiene arriba y abajo es el hueco entre dos bloques. */
const GAP_RATIO = 0.6;
/** Hasta cuántos anchos de blanca abajo del color de un bloque puede seguir su letra (clara, sin color). */
const LABEL_BELOW = 1.3;
const MIN_LIGHT = 40;
/** Una fila con menos de esta parte del ancho del bloque distinta del fondo son letras o chispas, no bloque. */
const LABEL_FILL = 0.6;

/** Más que esto entre el color de fondo de una fila y el de justo encima del teclado ya no es la zona de caída. */
const ZONE_BACKGROUND_DISTANCE = 60;
/**
 * Filas seguidas con otro fondo para que la zona termine, en anchos de blanca: una raya (como la línea donde suenan
 * las notas) no la corta; una franja que tapa la caída (una partitura que corre) mide mucho más.
 */
const ZONE_BACKGROUND_WIDTHS = 1;

/** El color de fondo de una fila sobre el teclado: la mediana de cada canal (letreros y rayas delgadas no cuentan). */
function rowBackground(background: Frame, y: number, x0: number, x1: number): [number, number, number] {
  const channels: number[][] = [[], [], []];
  for (let x = x0; x <= x1; x++) {
    const i = (y * background.width + x) * 4;
    for (let c = 0; c < 3; c++) channels[c].push(background.data[i + c]);
  }
  return channels.map((values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]) as [number, number, number];
}

/**
 * La zona de caída: desde justo encima del teclado (o del destello) hacia arriba, mientras haya movimiento y el fondo
 * siga igual. Con el fondo, se detiene donde empieza otra cosa encima (una franja con la partitura, un panel): lo que
 * se mueve ahí no cae, y los bloques que entran se ven cortados por ella.
 */
export function fallZone(keyboard: Keyboard, activity: Float32Array, background?: Frame): FallZone | null {
  const bottom = keyboard.top - (keyboard.fallGap ?? defaultFallGap(keyboard));
  if (bottom < 2) return null;
  const near: number[] = [];
  for (let y = bottom; y > Math.max(0, bottom - 20); y--) near.push(activity[y]);
  near.sort((a, b) => a - b);
  const reference = near[Math.floor(near.length / 2)];
  if (!(reference > 0)) return null;
  const first = keyboard.keys[0];
  const lastKey = keyboard.keys[keyboard.keys.length - 1];
  const x0 = Math.max(0, Math.round(first.x - first.halfWidth));
  const x1 = background ? Math.min(background.width - 1, Math.round(lastKey.x + lastKey.halfWidth)) : 0;
  // El fondo de la zona: la mediana de las filas de justo encima del teclado (la de más abajo puede ser una raya o un
  // destello que marca dónde suena la nota)
  let base: [number, number, number] | null = null;
  if (background) {
    const colors: [number, number, number][] = [];
    for (let y = bottom; y > Math.max(-1, bottom - 20); y--) colors.push(rowBackground(background, y, x0, x1));
    base = [0, 1, 2].map((c) => colors.map((color) => color[c]).sort((a, b) => a - b)[Math.floor(colors.length / 2)]) as [number, number, number];
  }
  let top = bottom;
  let quiet = 0;
  let other = 0;
  let matched = false;
  for (let y = bottom; y >= 0; y--) {
    if (background && base) {
      const [r, g, b] = rowBackground(background, y, x0, x1);
      if (Math.hypot(r - base[0], g - base[1], b - base[2]) > ZONE_BACKGROUND_DISTANCE) {
        // Lo distinto antes de llegar al fondo de la zona (la raya o el destello de abajo) no la termina
        if (matched && ++other >= Math.max(4, Math.round(keyboard.whiteWidth * ZONE_BACKGROUND_WIDTHS))) break;
        if (matched) continue;
      } else {
        matched = true;
        other = 0;
      }
    }
    if (activity[y] >= reference * 0.25) {
      top = y;
      quiet = 0;
    } else if (++quiet > 3) break;
  }
  return bottom - top + 1 >= keyboard.whiteWidth * 3 ? { top, bottom } : null;
}

function hueOf(data: Uint8ClampedArray, i: number): number {
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  return (h * 60 + 360) % 360;
}

/** Promedio de tonos de color en el círculo (el rojo está en 0 y en 360). */
function meanHue(sin: number, cos: number): number {
  return ((Math.atan2(sin, cos) * 180) / Math.PI + 360) % 360;
}

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const pixelDistance = (data: Uint8ClampedArray, base: Uint8ClampedArray, i: number) =>
  Math.hypot(data[i] - base[i], data[i + 1] - base[i + 1], data[i + 2] - base[i + 2]);

/** Los bloques de color que se ven en un cuadro, tecla por tecla. */
export function zoneBlocks(frame: Frame, background: Frame, keyboard: Keyboard, zone: FallZone): ZoneBlock[] {
  const { width, data } = frame;
  const base = background.data;
  const colorless = keyboard.dullBlocks ? isDull : isPlain;
  // Un bloque apagado se aleja menos del fondo
  const apart = keyboard.dullBlocks ? DULL_DISTANCE : BLOCK_DISTANCE;
  // Distinto del fondo: lejos de su color, o con color claro donde el fondo no tiene. Un bloque azul oscuro sobre una
  // imagen gris se parece al fondo en luz, pero no en color; el halo tenue de un bloque no llega a tener color claro.
  const differs = (at: number) => {
    const distance = pixelDistance(data, base, at);
    return distance >= apart || (distance >= COLOR_DISTANCE && !isPlain(data, at) && saturation(base, at) < FLAT_BACKGROUND);
  };
  const rows = zone.bottom - zone.top + 1;
  const keys = keyboard.keys;
  const nk = keys.length;
  const ww = keyboard.whiteWidth;
  // Por fila y tecla: el tono del bloque de color que cae ahí (+1; 0 = nada) y lo más claro cerca del centro
  const hue = new Float32Array(rows * nk);
  const light = new Float32Array(rows * nk);
  // Qué parte del ancho del bloque de esa tecla no es fondo en esa fila: un bloque lo llena; un letrero suelto, no
  const fill = new Float32Array(rows * nk).fill(1);
  const half = Math.max(1, Math.round(ww * 0.2));
  // Por tecla: dónde empiezan y terminan los tramos de color que le tocaron (su bloque mide lo mismo en todas las filas)
  const starts: number[][] = keys.map(() => []);
  const ends: number[][] = keys.map(() => []);
  type ColorRun = Run & { pixels: number; colored: number; sin: number; cos: number };
  // Bloques sin color: el halo alrededor de un bloque blanco, más tenue, no cuenta, o marcaría la tecla vecina y
  // adelantaría la nota. Se compara con lo claro que es la mayoría de lo que se ve en el cuadro (un título suelto no pesa)
  let plainFloor = 0;
  if (keyboard.plainBlocks) {
    const histogram = new Uint32Array(256);
    let visible = 0;
    for (let r = 0; r < rows; r++) {
      for (let x = 0; x < width; x++) {
        const i = ((zone.top + r) * width + x) * 4;
        if (!differs(i)) continue;
        histogram[Math.round(luminance(data, i))]++;
        visible++;
      }
    }
    let seen = 0;
    let level = 0;
    while (level < 255 && seen + histogram[level] < visible * PLAIN_LEVEL) seen += histogram[level++];
    plainFloor = level * PLAIN_HALO;
  }
  for (let r = 0; r < rows; r++) {
    const y = zone.top + r;
    keys.forEach((key, k) => {
      let peak = 0;
      const cx = Math.round(key.x);
      for (let x = Math.max(0, cx - half); x <= Math.min(width - 1, cx + half); x++) {
        const i = (y * width + x) * 4;
        if (differs(i)) peak = Math.max(peak, luminance(data, i));
      }
      light[r * nk + k] = peak;
    });
    const runs: ColorRun[] = [];
    // Desde el último píxel del tramo, ¿hubo fondo? Lo gris que no es fondo (el interior de una letra) se cruza hasta
    // el ancho de una tecla; el fondo, solo un poco, porque separa los bloques de teclas vecinas
    let crossedBackground = false;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (!differs(i)) {
        crossedBackground = true;
        continue;
      }
      // Tenue no es bloque, pero tampoco es hueco: puede ser el interior gris de una letra
      if (luminance(data, i) < plainFloor) continue;
      const plainPixel = colorless(data, i);
      const colored = !plainPixel || keyboard.plainBlocks === true;
      if (!colored && luminance(data, i) <= BRIGHT) continue;
      let last = runs[runs.length - 1];
      const reachable = last && (x - last.end <= ww * 0.35 || (!crossedBackground && x - last.end <= ww));
      crossedBackground = false;
      if (!reachable) {
        last = { start: x, end: x, pixels: 0, colored: 0, sin: 0, cos: 0 };
        runs.push(last);
      }
      last.end = x + 1;
      last.pixels++;
      if (colored) {
        // Sin color no hay tono que comparar: todos los bloques cuentan como del mismo color
        const angle = plainPixel ? 0 : (hueOf(data, i) * Math.PI) / 180;
        last.colored++;
        last.sin += Math.sin(angle);
        last.cos += Math.cos(angle);
      }
    }
    for (const run of runs) {
      const size = run.end - run.start;
      // Un tramo casi sin color es un destello, una chispa o un letrero
      if (size < ww * 0.3 || run.colored < run.pixels * 0.3) continue;
      const count = Math.max(1, Math.round(size / ww));
      for (let part = 0; part < count; part++) {
        const x = run.start + (size * (part + 0.5)) / count;
        let best = 0;
        for (let k = 1; k < nk; k++) if (Math.abs(keys[k].x - x) < Math.abs(keys[best].x - x)) best = k;
        hue[r * nk + best] = meanHue(run.sin, run.cos) + 1;
        // Lo más claro en todo el ancho del bloque, márgenes incluidos: en un bloque corto la letra lo ocupa casi
        // todo y su borde oscuro parecería un hueco si solo se mirara el centro
        let peak = 0;
        const from = Math.round(run.start + (size * part) / count);
        const to = Math.round(run.start + (size * (part + 1)) / count);
        for (let px = from; px < to; px++) {
          const i = (y * width + px) * 4;
          if (differs(i)) peak = Math.max(peak, luminance(data, i));
        }
        light[r * nk + best] = Math.max(light[r * nk + best], peak);
        starts[best].push(from);
        ends[best].push(to);
      }
    }
  }

  // Una letra con contorno oscuro (como una «E» blanca con borde) cruza el centro del bloque con rayas oscuras, pero a
  // sus lados sigue el color del bloque; el hueco entre dos notas, no. Por eso lo más claro de cada fila se mide en todo
  // el ancho del bloque de esa tecla (la mediana de sus tramos, sin la orilla), no solo en el centro.
  for (let k = 0; k < nk; k++) {
    if (starts[k].length < 3) continue;
    const left = starts[k].sort((a, b) => a - b)[Math.floor(starts[k].length / 2)];
    const right = ends[k].sort((a, b) => a - b)[Math.floor(ends[k].length / 2)];
    const margin = Math.max(1, Math.round((right - left) * 0.1));
    const x0 = Math.max(0, left + margin);
    const x1 = Math.min(width, right - margin);
    if (x1 - x0 < 2) continue;
    for (let r = 0; r < rows; r++) {
      const y = zone.top + r;
      let peak = 0;
      let filled = 0;
      for (let x = x0; x < x1; x++) {
        const i = (y * width + x) * 4;
        if (!differs(i)) continue;
        peak = Math.max(peak, luminance(data, i));
        filled++;
      }
      if (peak > light[r * nk + k]) light[r * nk + k] = peak;
      fill[r * nk + k] = filled / (x1 - x0);
    }
  }

  // Cada tecla, de arriba abajo: el bloque sigue mientras no aparezca un hueco oscuro. La letra del bloque (clara, o
  // en una cajita gris) no lo corta: arriba o abajo de ella el bloque sigue igual de claro.
  const blocks: ZoneBlock[] = [];
  const spread = Math.max(3, Math.round(ww * 0.4));
  // La letra va abajo del bloque, a veces en una cajita gris más alta que ancha: hacia abajo se cruza más. Abajo de un
  // bloque solo hay fondo (no cuenta), el borde con la nota siguiente (sigue cortando) o el destello del teclado.
  const below = Math.max(spread, Math.round(ww * LABEL_BELOW));
  const reach = Math.max(2, Math.round(ww * 0.26));
  const candidate = new Uint8Array(rows);
  for (let k = 0; k < nk; k++) {
    candidate.fill(0);
    let any = false;
    for (let r = 0; r < rows; r++) {
      if (!hue[r * nk + k]) continue;
      any = true;
      for (let d = -spread; d <= below; d++) if (r + d >= 0 && r + d < rows && light[(r + d) * nk + k] >= MIN_LIGHT) candidate[r + d] = 1;
    }
    if (!any) continue;
    const inBlock = (r: number) => {
      if (!candidate[r]) return false;
      let up = 0;
      let down = 0;
      for (let d = 1; d <= reach; d++) {
        if (r - d >= 0) up = Math.max(up, light[(r - d) * nk + k]);
        if (r + d < rows) down = Math.max(down, light[(r + d) * nk + k]);
      }
      const sides = r === 0 ? down : r === rows - 1 ? up : Math.min(up, down);
      return light[r * nk + k] >= GAP_RATIO * sides;
    };
    // El último bloque de esta tecla y la fila donde terminó su tramo (antes de recortar el halo)
    let above: { block: ZoneBlock; end: number } | null = null;
    let start = -1;
    let colored = 0;
    let sin = 0;
    let cos = 0;
    for (let r = 0; r <= rows; r++) {
      const on = r < rows && inBlock(r);
      if (on && start < 0) {
        start = r;
        colored = 0;
        sin = 0;
        cos = 0;
      }
      if (on && hue[r * nk + k]) {
        const angle = ((hue[r * nk + k] - 1) * Math.PI) / 180;
        colored++;
        sin += Math.sin(angle);
        cos += Math.cos(angle);
      }
      if (!on && start >= 0) {
        const length = r - start;
        let solid = 0;
        for (let row = start; row < r; row++) if (fill[row * nk + k] >= LABEL_FILL) solid++;
        if (solid < length * 0.5 || colored < 3 || colored < length * 0.3) {
          // Letras sueltas (casi ninguna fila llena el ancho) o algo sin color. Pegado debajo de un bloque es el nombre de
          // la nota, que Synthesia escribe en la parte de abajo de los bloques de las teclas negras: el bloque llega hasta
          // ahí. Solo, son chispas o un letrero, no un bloque.
          // (si a esa altura la tecla de al lado tiene un bloque, lo que se ve es su orilla, no un letrero)
          let beside = 0;
          for (let row = start; row < r; row++) if ((k > 0 && hue[row * nk + k - 1]) || (k + 1 < nk && hue[row * nk + k + 1])) beside++;
          if (above && start - above.end <= reach + 1 && length <= below && beside < length * 0.5) {
            above.block.bottom = r - 1;
            above.end = r;
          }
        } else {
          // El halo alrededor del bloque es de su color, pero más tenue: se recorta de las dos orillas, o adelantaría la nota.
          // Una orilla que toca el límite de la zona no se recorta: ahí el bloque está cortado, y muchos videos oscurecen
          // esas filas; si bajara, un bloque largo que aún entra parecería crecer en lugar de caer y se perdería.
          const body: number[] = [];
          for (let row = start; row < r; row++) body.push(light[row * nk + k]);
          body.sort((a, b) => a - b);
          const floor = GAP_RATIO * body[Math.floor(body.length / 2)];
          let top = start;
          let bottom = r - 1;
          if (r < rows) while (bottom > top && light[bottom * nk + k] < floor) bottom--;
          if (start > 0) while (top < bottom && light[top * nk + k] < floor) top++;
          above = null;
          if (bottom - top + 1 >= 3) {
            const block = { key: k, top, bottom, hue: meanHue(sin, cos) };
            blocks.push(block);
            above = { block, end: r };
          }
        }
        start = -1;
      }
    }
  }
  return blocks;
}

/**
 * A cuántos píxeles por cuadro caen los bloques: primero el salto más común de la orilla de abajo entre un cuadro y
 * el siguiente, y luego una recta por cada bloque seguido varios cuadros (más precisa). `null` si nada cae.
 */
export function fallSpeed(frames: ZoneBlock[][], rows: number): number | null {
  const last = rows - 1;
  const indexed = frames.map((blocks) => {
    const map = new Map<number, ZoneBlock[]>();
    for (const block of blocks) if (block.bottom < last) (map.get(block.key) ?? map.set(block.key, []).get(block.key)!).push(block);
    return map;
  });
  const counts = new Map<number, number>();
  for (let f = 0; f + 1 < frames.length; f++) {
    for (const [key, blocks] of indexed[f]) {
      for (const next of indexed[f + 1].get(key) ?? []) {
        for (const block of blocks) {
          const shift = next.bottom - block.bottom;
          if (shift >= 1 && shift <= rows / 2) counts.set(shift, (counts.get(shift) ?? 0) + 1);
        }
      }
    }
  }
  if (counts.size === 0) return null;
  const [mode, modeCount] = [...counts].sort((a, b) => b[1] - a[1])[0];
  if (modeCount < 10) return null;
  const slopes: number[] = [];
  const used = frames.map(() => new Set<ZoneBlock>());
  for (let f = 0; f < frames.length; f++) {
    for (const blocks of indexed[f].values()) {
      for (const first of blocks) {
        if (used[f].has(first)) continue;
        // Se sigue el bloque aunque el navegador repita un cuadro (no baja) o se salte uno (baja el doble): la recta
        // da lo que baja en promedio por cada cuadro pedido
        const chain: [number, number][] = [[f, first.bottom]];
        let current = first;
        for (let g = f + 1; g < frames.length; g++) {
          let next: ZoneBlock | undefined;
          for (const block of indexed[g].get(current.key) ?? []) {
            const shift = block.bottom - current.bottom;
            if (used[g].has(block) || shift < 0 || shift > 2 * mode + 2) continue;
            if (!next || Math.abs(shift - mode) < Math.abs(next.bottom - current.bottom - mode)) next = block;
          }
          if (!next) break;
          used[g].add(next);
          chain.push([g, next.bottom]);
          current = next;
        }
        if (chain.length < 6) continue;
        const mx = chain.reduce((sum, [x]) => sum + x, 0) / chain.length;
        const my = chain.reduce((sum, [, y]) => sum + y, 0) / chain.length;
        const sxx = chain.reduce((sum, [x]) => sum + (x - mx) ** 2, 0);
        const slope = chain.reduce((sum, [x, y]) => sum + (x - mx) * (y - my), 0) / sxx;
        // Algo quieto (un logo) no cuenta para la velocidad
        if (slope >= 0.5) slopes.push(slope);
      }
    }
  }
  if (slopes.length === 0) return mode;
  slopes.sort((a, b) => a - b);
  return slopes[Math.floor(slopes.length / 2)];
}

/**
 * El instante real de cada cuadro, en cuadros desde el primero: lo que avanzaron los bloques desde el cuadro anterior
 * (la mediana de todos) entre la velocidad. Un cuadro repetido no avanza y uno saltado avanza el doble. Sin bloques
 * que comparar, se cuenta un cuadro.
 */
export function frameClock(frames: ZoneBlock[][], speed: number, last: number): number[] {
  const clock = [0];
  let falling = frames.length > 0 && frames[0].length > 0;
  let repeated = 0;
  for (let f = 1; f < frames.length; f++) {
    const moving: number[] = [];
    let still = 0;
    for (const block of frames[f]) {
      let best: number | null = null;
      for (const previous of frames[f - 1]) {
        if (previous.key !== block.key) continue;
        if (previous.top === block.top && previous.bottom === block.bottom) still++;
        const shift = edgeShift(previous, block, last);
        if (shift === null || shift < 1 || shift > 2 * speed + 2) continue;
        if (best === null || Math.abs(shift - speed) < Math.abs(best - speed)) best = shift;
      }
      if (best !== null) moving.push(best);
    }
    moving.sort((a, b) => a - b);
    // Un salto grande en que todos los bloques bajan juntos: la grabación se había congelado (la computadora iba
    // ocupada) y ahora alcanza el instante real
    // (gana si lo confirman más bloques que el paso normal: con dos notas iguales una encima de otra, el paso normal
    // puede emparejar un bloque con el de al lado)
    const jump = still < frames[f].length ? bigJump(frames[f - 1], frames[f], speed, last) : null;
    if (jump !== null && jump.count > moving.length) {
      // Los cuadros congelados mostraban todos el mismo instante
      const frozenAt = clock[f - 1 - repeated];
      for (let g = f - repeated; g < f; g++) clock[g] = frozenAt;
      clock.push(frozenAt + jump.shift / speed);
      repeated = 0;
      falling = true;
      continue;
    }
    // Si lo que caía se detuvo todo a la vez, el navegador repitió el cuadro. Más de dos repetidos seguidos ya no lo
    // son: es algo quieto (un logo) con nada cayendo, y el tiempo sí pasa
    let step = moving.length > 0 ? moving[Math.floor(moving.length / 2)] / speed : still > 0 && falling ? 0 : 1;
    repeated = moving.length === 0 && still > 0 && still === frames[f].length ? repeated + 1 : 0;
    if (step === 0 && repeated > 2) step = 1;
    if (moving.length > 0) falling = true;
    else if (still === 0) falling = false;
    clock.push(clock[f - 1] + step);
  }
  return clock;
}

/** El salto en que coinciden al menos dos bloques, más grande que lo normal entre dos cuadros; `null` si no lo hay. */
function bigJump(before: ZoneBlock[], after: ZoneBlock[], speed: number, last: number): { shift: number; count: number } | null {
  const shifts: number[] = [];
  for (const block of after) {
    for (const previous of before) {
      if (previous.key !== block.key) continue;
      const shift = edgeShift(previous, block, last);
      if (shift !== null && shift > 2 * speed + 2 && shift <= last * 0.75) shifts.push(shift);
    }
  }
  let best: number[] = [];
  for (const shift of shifts) {
    const agreeing = shifts.filter((other) => Math.abs(other - shift) <= 2);
    if (agreeing.length > best.length) best = agreeing;
  }
  if (best.length < 2) return null;
  best.sort((a, b) => a - b);
  return { shift: best[Math.floor(best.length / 2)], count: best.length };
}

/**
 * El reloj medido sumando lo que bajan los bloques acumula su redondeo y a la larga se desvía (en 100 s descuadra el
 * pulso). Se le quita esa deriva lenta, la mediana de su diferencia con los cuadros pedidos en ±40 cuadros (2 s), y
 * se conserva lo que cada cuadro se adelanta o se atrasa: repetidos, saltados o una grabación que se congela.
 */
export function steadyClock(clock: number[]): number[] {
  const reach = 40;
  const offset = clock.map((value, f) => value - f);
  return clock.map((_, f) => {
    const around = offset.slice(Math.max(0, f - reach), Math.min(clock.length, f + reach + 1)).sort((a, b) => a - b);
    return f + offset[f] - around[Math.floor(around.length / 2)];
  });
}

/** Cuánto bajó un bloque de un cuadro a otro, por la orilla que se vea completa en los dos. */
function edgeShift(before: ZoneBlock, after: ZoneBlock, last: number): number | null {
  if (before.bottom < last && after.bottom < last) return after.bottom - before.bottom;
  if (before.top > 0 && after.top > 0) return after.top - before.top;
  return null;
}

/**
 * Las manos por el color: muchos videos pintan cada mano de un color. Si los bloques tienen dos tonos bien distintos,
 * la mano izquierda es la del tono con las notas más graves. `null` si hay un solo color.
 */
export function handsByColor(notes: { hue: number; midi: number }[]): ('right' | 'left')[] | null {
  if (notes.length < 6) return null;
  const bins = new Array<number>(36).fill(0);
  for (const note of notes) bins[Math.floor(note.hue / 10) % 36]++;
  const first = bins.indexOf(Math.max(...bins));
  let second = -1;
  bins.forEach((count, bin) => {
    const apart = Math.min(Math.abs(bin - first), 36 - Math.abs(bin - first));
    if (apart >= 4 && (second < 0 || count > bins[second])) second = bin;
  });
  if (second < 0 || bins[second] < Math.max(3, notes.length * 0.1)) return null;
  const centers = [first * 10 + 5, second * 10 + 5];
  const group = notes.map((note) => (hueDistance(note.hue, centers[0]) <= hueDistance(note.hue, centers[1]) ? 0 : 1));
  const median = (g: number) => {
    const pitches = notes.filter((_, i) => group[i] === g).map((note) => note.midi).sort((a, b) => a - b);
    return pitches[Math.floor(pitches.length / 2)];
  };
  const leftGroup = median(0) < median(1) ? 0 : 1;
  return group.map((g) => (g === leftGroup ? 'left' : 'right'));
}

/** A menos de esta parte del ancho de una blanca de la orilla de abajo de la zona, un bloque ya llegó. */
const PIN_WIDTHS = 0.75;

export type BlockReading = { notes: HeardNote[]; speed: number; handsByColor: boolean };

/** Un bloque que sigue idéntico durante estos cuadros seguidos (medio segundo a 20 por segundo) no cae: es parte del video. */
const STATIC_FRAMES = 10;

/**
 * Quita lo que está quieto dentro de la zona: un logo, una marca de agua, la barra de avance del programa. Un bloque
 * que cae no dura medio segundo en el mismo lugar; uno que tapa toda la zona (una nota muy larga) sí, pero no tiene
 * orillas a la vista y no dice nada. Si se quedaran, al callar la música parecería que el video se congeló. Tiene que
 * verse idéntico en todos esos cuadros: una nota que se repite cada medio segundo pasa por el mismo lugar, pero no se queda.
 */
export function dropStatic(frames: ZoneBlock[][]): ZoneBlock[][] {
  const id = (block: ZoneBlock) => (block.key * 4096 + block.top) * 4096 + block.bottom;
  // Solo cuentan los cuadros donde algo cambió: si todo está idéntico, el video se repitió o la grabación se congeló
  const changed = frames.map((blocks, f) => f === 0 || blocks.length !== frames[f - 1].length || blocks.some((block, i) => id(block) !== id(frames[f - 1][i])));
  // Cuántos cuadros seguidos (de los que cambiaron) lleva cada bloque idéntico, contando hacia atrás y hacia adelante
  const since = frames.map(() => new Map<number, number>());
  const until = frames.map(() => new Map<number, number>());
  for (let f = 0; f < frames.length; f++) {
    for (const block of frames[f]) since[f].set(id(block), (since[f - 1]?.get(id(block)) ?? 0) + (changed[f] ? 1 : 0));
  }
  for (let f = frames.length - 1; f >= 0; f--) {
    for (const block of frames[f]) until[f].set(id(block), (until[f + 1]?.get(id(block)) ?? 0) + (changed[f + 1] ?? true ? 1 : 0));
  }
  return frames.map((blocks, f) => blocks.filter((block) => since[f].get(id(block))! + until[f].get(id(block))! <= STATIC_FRAMES));
}

/**
 * Donde los bloques entran a la zona no siempre es su primera fila: la barra de arriba del programa puede tapar unas
 * filas más, o dejarlos ver a medias. Un bloque que entra se queda con la orilla de arriba en esa fila mientras la de
 * abajo baja, así que esa fila junta muchas más orillas de arriba que cualquier otra. Los bloques que llegan hasta ahí
 * se marcan como cortados (orilla de arriba en 0), o parecerían crecer en lugar de caer y se perderían.
 */
export function cutAtCeiling(frames: ZoneBlock[][], rows: number): ZoneBlock[][] {
  const reach = Math.max(4, Math.floor(rows * 0.35));
  const tops = new Array<number>(reach).fill(0);
  const keys = Array.from({ length: reach }, () => new Set<number>());
  let total = 0;
  for (const blocks of frames) {
    for (const block of blocks) {
      if (block.top > 0 && block.top < reach) {
        tops[block.top]++;
        keys[block.top].add(block.key);
      }
      total++;
    }
  }
  let ceiling = 1;
  for (let row = 2; row < reach; row++) if (tops[row] > tops[ceiling]) ceiling = row;
  const others = tops.filter((_, row) => row > 0 && Math.abs(row - ceiling) > 1);
  const usual = others.reduce((sum, count) => sum + count, 0) / Math.max(1, others.length);
  // Una fila normal junta una orilla por cada bloque que pasa; el techo, una por cada cuadro en que un bloque entra
  // (y en varias teclas: una sola cosa que crece desde un punto fijo es una animación, no el techo)
  if (tops[ceiling] < Math.max(10, usual * 5) || tops[ceiling] < total * 0.02 || keys[ceiling].size < 3) ceiling = 0;
  if (ceiling === 0) return frames;
  // Lo que queda entero por encima del techo es la propia barra (su avance, sus botones), no un bloque
  return frames.map((blocks) => blocks.filter((block) => block.bottom > ceiling + 1).map((block) => (block.top <= ceiling + 1 ? { ...block, top: 0 } : block)));
}

/** De los bloques vistos en cada cuadro a notas: cuándo empieza y termina cada una, y con qué mano va. */
export function notesFromBlocks(seen: ZoneBlock[][], keyboard: Keyboard, zone: FallZone, fps: number): BlockReading | null {
  const frames = dropStatic(cutAtCeiling(seen, zone.bottom - zone.top + 1));
  const rows = zone.bottom - zone.top + 1;
  // Una orilla de abajo muy cerca del final de la zona no es la del bloque: ya llegó al teclado o se metió en el destello
  // que marca la nota (en algunos videos, unas filas arriba de la última). Se toma como cortada.
  const pin = Math.max(2, Math.round(keyboard.whiteWidth * PIN_WIDTHS));
  const last = Math.max(1, rows - 1 - pin);
  const speed = fallSpeed(frames, last + 1);
  if (!speed) return null;
  // Fila (dentro de la zona) donde el bloque toca el teclado y suena
  const hit = keyboard.top - zone.top;
  // El cuadro que da el navegador no siempre es justo el del instante que se pidió (videos con cuadros desparejos,
  // como los de TikTok: a veces repite uno, a veces se salta otro). Como todos los bloques caen juntos, lo que se
  // movieron desde el cuadro anterior dice cuánto tiempo pasó de verdad.
  const clock = steadyClock(frameClock(frames, speed, last));
  // Solo cuentan los bloques que se ven caer: en un cuadro cercano, la misma tecla tiene un bloque donde debía estar
  // según el tiempo que pasó, y movido entero (las dos orillas, si se ven). Algo quieto (un logo, un letrero) aparece
  // igual aunque pase el tiempo: si eso pasa en tantos cuadros como en los que parece caer, no cae. Un logo de dos
  // partes puede parecer caer cuando la de arriba queda, unos cuadros después, donde estaba la de abajo.
  const isFalling = (f: number, block: ZoneBlock) => {
    let moving = 0;
    let still = 0;
    for (let g = Math.max(0, f - 4); g <= Math.min(frames.length - 1, f + 4); g++) {
      const expected = (clock[f] - clock[g]) * speed;
      if (Math.abs(expected) < 1) continue;
      let moved = false;
      let same = false;
      for (const other of frames[g]) {
        if (other.key !== block.key) continue;
        if (Math.abs(expected) >= 2 && other.top === block.top && other.bottom === block.bottom) same = true;
        const shift = edgeShift(other, block, last);
        if (shift === null || Math.abs(shift - expected) > Math.max(2.5, Math.abs(expected) * 0.25)) continue;
        // Con poco tiempo de por medio la tolerancia es mayor que lo que debía bajar: quieto no cuenta como caer
        if (Math.abs(shift) < Math.abs(expected) / 2) continue;
        // Si se ven las dos orillas en los dos cuadros, bajan lo mismo (un bloque que crece o se encoge no cae)
        const whole = other.top > 0 && block.top > 0 && other.bottom < last && block.bottom < last;
        if (whole && Math.abs(block.top - other.top - (block.bottom - other.bottom)) > 2) continue;
        moved = true;
      }
      if (moved) moving++;
      if (same) still++;
    }
    return moving > still;
  };
  type Estimate = { t: number; hue: number; length: number };
  const onsets = keyboard.keys.map((): Estimate[] => []);
  const offsets = keyboard.keys.map((): Estimate[] => []);
  frames.forEach((blocks, f) => {
    for (const block of blocks) {
      if (!isFalling(f, block)) continue;
      const estimate = { hue: block.hue, length: block.bottom - block.top + 1 };
      if (block.bottom < last) onsets[block.key].push({ ...estimate, t: (clock[f] + (hit - block.bottom - 1) / speed) / fps });
      if (block.top > 0) offsets[block.key].push({ ...estimate, t: (clock[f] + (hit - block.top) / speed) / fps });
    }
  });
  // En cuántos cuadros se podía ver esa orilla dentro de la zona (los repetidos no cuentan: no traen nada nuevo)
  const same = (a: ZoneBlock[], b: ZoneBlock[]) =>
    a.length === b.length && a.every((block, i) => block.key === b[i].key && block.top === b[i].top && block.bottom === b[i].bottom);
  const fresh = frames.map((blocks, f) => f === 0 || !same(blocks, frames[f - 1]));
  const visible = (t: number) => {
    let count = 0;
    for (let f = 0; f < frames.length; f++) {
      if (!fresh[f]) continue;
      const row = hit - (t * fps - clock[f]) * speed;
      if (row >= 0 && row < last) count++;
    }
    return count;
  };
  // Las estimaciones de un bloque real caen casi en el mismo instante. Las de algo quieto (un logo) avanzan un cuadro por
  // cuadro y, si tiene dos partes, se intercalan: por eso un grupo vale por cuántas caen cerca de un mismo punto, no
  // por encadenar vecinas.
  const window = Math.min(0.03, 0.6 / fps);
  const groups = (list: Estimate[]) => {
    const sorted = [...list].sort((a, b) => a.t - b.t);
    const taken = new Uint8Array(sorted.length);
    const out: { t: number; hue: number; length: number; count: number }[] = [];
    for (;;) {
      // El punto con más estimaciones a su alrededor, entre las que quedan
      let best = -1;
      let bestCount = 0;
      let low = 0;
      let high = 0;
      for (let i = 0; i < sorted.length; i++) {
        if (taken[i]) continue;
        while (sorted[low].t < sorted[i].t - window) low++;
        if (high < i) high = i;
        while (high + 1 < sorted.length && sorted[high + 1].t <= sorted[i].t + window) high++;
        let count = 0;
        for (let j = low; j <= high; j++) if (!taken[j]) count++;
        if (count > bestCount) {
          bestCount = count;
          best = i;
        }
      }
      if (best < 0 || bestCount < 3) break;
      const center = sorted[best].t;
      const items: Estimate[] = [];
      sorted.forEach((item, j) => {
        if (!taken[j] && Math.abs(item.t - center) <= window) {
          taken[j] = 1;
          items.push(item);
        }
      });
      if (items.length < Math.max(3, 0.4 * visible(center))) continue;
      const times = items.map((item) => item.t).sort((a, b) => a - b);
      const sin = items.reduce((sum, item) => sum + Math.sin((item.hue * Math.PI) / 180), 0);
      const cos = items.reduce((sum, item) => sum + Math.cos((item.hue * Math.PI) / 180), 0);
      out.push({ t: times[Math.floor(times.length / 2)], hue: meanHue(sin, cos), length: Math.max(...items.map((item) => item.length)), count: items.length });
    }
    return out.sort((a, b) => a.t - b.t);
  };

  const found: { key: number; start: number; end: number; hue: number }[] = [];
  keyboard.keys.forEach((_, key) => {
    const starts = groups(onsets[key]);
    const ends = groups(offsets[key]);
    starts.forEach((start, i) => {
      const next = starts[i + 1]?.t ?? Infinity;
      const end = ends.find((candidate) => candidate.t > start.t + 0.05 && candidate.t <= next + 0.05);
      // Sin orilla de arriba a la vista (el video termina): lo más largo que se vio del bloque
      const fallback = start.t + start.length / speed / fps;
      found.push({ key, start: start.t, end: end ? end.t : Math.min(next, fallback), hue: start.hue });
    });
  });
  found.sort((a, b) => a.start - b.start || keyboard.keys[a.key].midi - keyboard.keys[b.key].midi);
  const hands = handsByColor(found.map((note) => ({ hue: note.hue, midi: keyboard.keys[note.key].midi })));
  const notes: HeardNote[] = found.map((note, i) => ({
    start: Math.max(0, note.start),
    duration: Math.max(1 / fps, note.end - note.start),
    midi: keyboard.keys[note.key].midi,
    amplitude: 1,
    ...(hands ? { hand: hands[i] } : {}),
  }));
  return { notes, speed, handsByColor: hands !== null };
}
