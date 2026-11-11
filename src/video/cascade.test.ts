import { describe, expect, it } from 'vitest';
import { arrange, type HeardNote } from '../mp3/arrange';
import {
  blackKeysInRow,
  changedShare,
  dropStatic,
  keyboardVisible,
  blocksOverKeys,
  detectNotes,
  fallRows,
  fallZone,
  findKeyboards,
  handsByColor,
  notesFromBlocks,
  zoneBlocks,
  medianFrame,
  readFrame,
  rowActivity,
  shiftOctave,
  steadyClock,
  tuneFallRows,
  type Frame,
  type Keyboard,
} from './cascade';
import { readFrames, type FrameSource } from './read';

// ---------- Videos dibujados ----------

const WHITE_OF = [0, 2, 4, 5, 7, 9, 11];
/** Centro de cada negra en una octava, en anchos de blanca desde la orilla izquierda del Do. */
const BLACK_AT: Record<'centrado' | 'real', Record<number, number>> = {
  centrado: { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 },
  // Como el video de Fer: el hueco entre grupos es 1.5 veces el de dentro del grupo
  real: { 1: 0.95, 3: 2.1, 6: 3.9, 8: 5.05, 10: 6.2 },
};

type Scene = {
  width: number;
  height: number;
  /** Ancho de una blanca. */
  white: number;
  /** MIDI de la primera blanca (orilla izquierda en x = 0). */
  firstWhite: number;
  /** Dónde empieza el teclado (arriba de las negras). */
  top: number;
  layout?: 'centrado' | 'real';
  /** Ancho de las negras (fracción del ancho de blanca); con `jitter`, cada una varía (como una cámara). */
  blackWidth?: number;
  jitter?: number;
};

type RGB = [number, number, number];
/**
 * Un bloque que cae, en filas del cuadro: con borde oscuro arriba y abajo y, si se pide, su letra en una cajita clara.
 * `cross`: filas (contadas desde abajo) que una raya oscura cruza por el centro, con el color del bloque a los lados,
 * como el contorno de una «E». `box`: alto de una cajita gris abajo del bloque, con la letra blanca (sin color).
 * `halo`: filas de luz tenue del color del bloque arriba y abajo de él, que se desvanece.
 */
type Falling = { midi: number; top: number; bottom: number; color: RGB; label?: boolean; cross?: number[]; box?: number; halo?: number };
/**
 * `glow`: teclas con un destello blanco justo encima, de tres blancas de ancho (como en muchos videos de TikTok).
 * `falling`: bloques que caen en la zona de arriba. `rects`: cosas encima del video que no caen (un logo).
 */
type Paint = {
  lit?: number[];
  blocks?: number[];
  glow?: number[];
  flash?: boolean;
  color?: RGB;
  falling?: Falling[];
  rects?: { x0: number; y0: number; x1: number; y1: number; color: RGB }[];
  /** Color del fondo, si no es el oscuro de siempre. */
  back?: RGB;
  /** Cuánta luz conserva cada una de las primeras filas del cuadro: videos donde los bloques aparecen desvaneciéndose. */
  fadeTop?: number[];
};

function keyGeometry(scene: Scene) {
  const keys: { midi: number; left: number; right: number; black: boolean }[] = [];
  const firstIndex = WHITE_OF.indexOf(scene.firstWhite % 12);
  const octaveStart = scene.firstWhite - (scene.firstWhite % 12);
  const whites = Math.ceil(scene.width / scene.white) + 1;
  for (let i = 0; i < whites; i++) {
    const index = firstIndex + i;
    const midi = octaveStart + 12 * Math.floor(index / 7) + WHITE_OF[index % 7];
    keys.push({ midi, left: i * scene.white, right: (i + 1) * scene.white, black: false });
  }
  const layout = BLACK_AT[scene.layout ?? 'centrado'];
  const cLeft = -firstIndex * scene.white; // orilla izquierda del Do de la primera octava
  for (let octave = 0; cLeft + octave * 7 * scene.white < scene.width; octave++) {
    for (const [pitch, at] of Object.entries(layout)) {
      const variation = scene.jitter ? 1 + scene.jitter * Math.sin(octave * 5 + Number(pitch)) : 1;
      const half = ((scene.blackWidth ?? 0.6) * scene.white * variation) / 2;
      const x = cLeft + (octave * 7 + at) * scene.white;
      keys.push({ midi: octaveStart + 12 * octave + Number(pitch), left: x - half, right: x + half, black: true });
    }
  }
  return keys;
}

/** Dibuja un cuadro: fondo oscuro, bloques que caen justo encima del teclado y el teclado con teclas encendidas. */
function draw(scene: Scene, paint: Paint = {}): Frame {
  const { width, height } = scene;
  const data = new Uint8ClampedArray(width * height * 4);
  const set = (x: number, y: number, [r, g, b]: number[]) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const i = (Math.round(y) * width + Math.round(x)) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  };
  const color = paint.color ?? [120, 220, 40];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) set(x, y, paint.flash ? [250, 250, 250] : (paint.back ?? [30, 30, 36]));
  if (paint.flash) return { width, height, data };

  const keys = keyGeometry(scene);
  const blackHeight = scene.white * 2.6;
  const whiteHeight = scene.white * 4;
  for (const key of keys.filter((k) => !k.black)) {
    const fill = paint.lit?.includes(key.midi) ? color : [240, 240, 240];
    for (let y = scene.top; y < scene.top + whiteHeight; y++) for (let x = Math.ceil(key.left); x < key.right; x++) set(x, y, x === Math.ceil(key.left) ? [60, 60, 60] : fill);
  }
  for (const key of keys.filter((k) => k.black)) {
    const fill = paint.lit?.includes(key.midi) ? color : [20, 20, 20];
    for (let y = scene.top; y < scene.top + blackHeight; y++) for (let x = Math.ceil(key.left); x < key.right; x++) set(x, y, fill);
  }
  // Bloques que caen: llegan hasta 2 px arriba del teclado, del ancho de su tecla (un poco más angostos)
  for (const midi of paint.blocks ?? []) {
    const key = keys.find((k) => k.midi === midi)!;
    const left = key.black ? key.left : key.left + 2;
    const right = key.black ? key.right : key.right - 2;
    for (let y = scene.top - 40; y < scene.top - 2; y++) for (let x = Math.ceil(left); x < right; x++) set(x, y, color);
  }
  // Bloques que caen: del ancho de su tecla (un poco más angostos), borde oscuro de 1 px y la letra cerca de abajo
  for (const block of paint.falling ?? []) {
    const key = keys.find((k) => k.midi === block.midi)!;
    const left = Math.ceil(key.black ? key.left : key.left + 2);
    const right = key.black ? key.right : key.right - 2;
    const dark: RGB = [block.color[0] * 0.3, block.color[1] * 0.3, block.color[2] * 0.3];
    const middle = (left + right) / 2;
    for (let d = 1; d <= (block.halo ?? 0); d++) {
      const fade = 0.5 * (1 - (d - 1) / block.halo!);
      const glow: RGB = [30 + (block.color[0] - 30) * fade, 30 + (block.color[1] - 30) * fade, 36 + (block.color[2] - 36) * fade];
      for (const y of [Math.round(block.bottom) + d, Math.round(block.top) - d]) if (y < scene.top) for (let x = left; x < right; x++) set(x, y, glow);
    }
    for (let y = Math.max(0, Math.round(block.top)); y <= Math.min(scene.top - 1, Math.round(block.bottom)); y++) {
      const edge = !block.halo && (y === Math.round(block.top) || y === Math.round(block.bottom));
      const label = block.label && y >= block.bottom - 7 && y <= block.bottom - 3;
      // En una fila, el borde oscuro de la letra tapa el centro del bloque (como el travesaño de una «A»)
      const crossbar = label && Math.round(y) === Math.round(block.bottom - 5);
      // Y en la fila de abajo, el interior gris de la letra, más ancho que lo que se une de un fondo oscuro
      const hollow = label && !key.black && Math.round(y) === Math.round(block.bottom - 4);
      for (let x = left; x < right; x++) {
        const inLabel = label && x >= left + 1 && x < right - 1;
        if (hollow && Math.abs(x - middle) <= scene.white * 0.3) {
          set(x, y, [75, 75, 75]);
          continue;
        }
        const fromBottom = Math.round(block.bottom) - y;
        if (block.cross?.includes(fromBottom) && Math.abs(x - middle) <= (right - left) * 0.3) {
          set(x, y, [30, 30, 36]);
          continue;
        }
        if (block.box && fromBottom >= 1 && fromBottom <= block.box) {
          // Una «E» blanca: trazo vertical y tres rayas, con margen gris de 3 filas arriba y abajo
          const inLetter = fromBottom >= 4 && fromBottom <= block.box - 3;
          const stroke = inLetter && (Math.abs(x - (middle - 4)) <= 1 || ((fromBottom - 4) % 8 <= 1 && x >= middle - 4 && x <= middle + 5));
          set(x, y, stroke ? [240, 240, 240] : [95, 98, 100]);
          continue;
        }
        const dimCenter = crossbar && Math.abs(x - middle) <= scene.white * 0.25;
        // El borde de la letra es del color del bloque pero oscuro (tiene color, poca luz)
        set(x, y, edge ? dark : dimCenter ? [block.color[0] * 0.3, block.color[1] * 0.45, block.color[2] * 0.3] : inLabel ? (x % 3 === 0 ? [90, 95, 85] : [235, 235, 235]) : block.color);
      }
    }
  }
  for (const rect of paint.rects ?? []) for (let y = rect.y0; y < rect.y1; y++) for (let x = rect.x0; x < rect.x1; x++) set(x, y, rect.color);
  // El destello tapa la punta del bloque y se abre hacia los lados, sobre las vecinas
  for (const midi of paint.glow ?? []) {
    const key = keys.find((k) => k.midi === midi)!;
    const middle = (key.left + key.right) / 2;
    for (let y = scene.top - 14; y < scene.top; y++) for (let x = Math.ceil(middle - 1.5 * scene.white); x < middle + 1.5 * scene.white; x++) set(x, y, [250, 250, 250]);
  }
  (paint.fadeTop ?? []).forEach((keep, y) => {
    for (let i = y * width * 4; i < (y + 1) * width * 4; i += 4) for (let c = 0; c < 3; c++) data[i + c] *= keep;
  });
  return { width, height, data };
}

const BASE: Scene = { width: 480, height: 320, white: 24, firstWhite: 48, top: 180 };

/** Un video de cuadros a partir de una lista de "qué suena en cada cuadro". */
function video(scene: Scene, paints: Paint[]) {
  return paints.map((paint) => draw(scene, paint));
}

function keyboardOf(scene: Scene, frames?: Frame[]): { keyboard: Keyboard; background: Frame } {
  const sample = frames ?? video(scene, [{}, {}, {}]);
  const background = medianFrame(sample);
  const [keyboard] = findKeyboards(background, rowActivity(sample, background));
  return { keyboard, background };
}

const keyAt = (keyboard: Keyboard, midi: number) => keyboard.keys.find((key) => key.midi === midi);

// ---------- Pruebas ----------

describe('teclado', () => {
  it('encuentra las negras en grupos de 2 y 3 en la fila de las negras, y nada en la de las blancas ni en la de los bloques', () => {
    const frame = draw(BASE);
    const black = blackKeysInRow(frame, BASE.top + 20);
    expect(black).not.toBeNull();
    expect(black!.groups.map((group) => group.length).slice(1, -1).every((size) => size === 2 || size === 3)).toBe(true);
    expect(black!.whiteWidth).toBeCloseTo(24, 0);
    expect(blackKeysInRow(frame, BASE.top + 80)).toBeNull();
    expect(blackKeysInRow(frame, 50)).toBeNull();
  });

  it('nombra cada tecla por su lugar y pone el Do más cercano al centro como Do central', () => {
    const { keyboard } = keyboardOf(BASE);
    expect(keyboard).toBeDefined();
    // 20 blancas desde Do3: el Do4 queda en el centro
    const c4 = keyAt(keyboard, 60)!;
    expect(c4.black).toBe(false);
    expect(Math.abs(c4.x - (7 * 24 + 12))).toBeLessThan(5);
    const cSharp4 = keyAt(keyboard, 61)!;
    expect(cSharp4.black).toBe(true);
    expect(Math.abs(cSharp4.x - 8 * 24)).toBeLessThan(3);
    // Cada blanca dibujada está, en orden
    const whites = keyboard.keys.filter((key) => !key.black).map((key) => key.midi);
    expect(whites.slice(0, 8)).toEqual([48, 50, 52, 53, 55, 57, 59, 60]);
  });

  it('funciona con negras que no están justo en la raya entre blancas, como en el video de Fer', () => {
    const scene: Scene = { ...BASE, layout: 'real' };
    const { keyboard } = keyboardOf(scene);
    expect(keyboard.whiteWidth).toBeCloseTo(24, 0);
    for (const midi of [55, 57, 59, 60, 62, 64, 65, 67]) {
      const key = keyAt(keyboard, midi)!;
      const left = (WHITE_OF.indexOf(midi % 12) + 7 * (Math.floor(midi / 12) - 4)) * 24;
      // El punto donde se mira la blanca cae dentro de su tecla
      expect(key.x, `blanca ${midi}`).toBeGreaterThan(left + 2);
      expect(key.x, `blanca ${midi}`).toBeLessThan(left + 22);
    }
  });

  it('un teclado completo de 88 teclas empieza en La0', () => {
    const scene: Scene = { width: 52 * 12, height: 200, white: 12, firstWhite: 21, top: 100, blackWidth: 0.6 };
    const { keyboard } = keyboardOf(scene);
    const whites = keyboard.keys.filter((key) => !key.black);
    expect(whites).toHaveLength(52);
    expect(whites[0].midi).toBe(21);
    expect(whites[whites.length - 1].midi).toBe(108);
  });

  it('con dos teclados (el dibujado y el de la cámara), prefiere el dibujado, con notas cayendo encima', () => {
    const drawn: Scene = { ...BASE, height: 480, top: 150 };
    const camera: Scene = { ...BASE, height: 480, top: 330, jitter: 0.25 };
    const frames = [0, 1, 2, 3, 4].map((i) => {
      const top = draw(drawn, { blocks: [[60, 64, 67, 72, 55][i]] });
      const bottom = draw(camera);
      // Junta las dos mitades: arriba el dibujado, abajo la "cámara"
      const data = new Uint8ClampedArray(top.data);
      data.set(bottom.data.subarray(300 * 480 * 4), 300 * 480 * 4);
      return { width: 480, height: 480, data };
    });
    const background = medianFrame(frames);
    const keyboards = findKeyboards(background, rowActivity(frames, background));
    expect(keyboards.length).toBe(2);
    expect(keyboards[0].top).toBe(150);
  });

  it('cambiar la octava recorre todas las teclas', () => {
    const { keyboard } = keyboardOf(BASE);
    const lower = shiftOctave(keyboard, -1);
    expect(lower.keys.map((key) => key.midi)).toEqual(keyboard.keys.map((key) => key.midi - 12));
  });
});

describe('bloques que caen', () => {
  it('un bloque de una blanca marca solo esa tecla, no la negra de al lado', () => {
    const { keyboard, background } = keyboardOf(BASE);
    const over = blocksOverKeys(draw(BASE, { blocks: [62] }), background, keyboard);
    const marked = keyboard.keys.filter((_, k) => over[k]).map((key) => key.midi);
    expect(marked).toEqual([62]);
  });

  it('dos blancas vecinas juntas son dos notas', () => {
    const { keyboard, background } = keyboardOf(BASE);
    const over = blocksOverKeys(draw(BASE, { blocks: [60, 62] }), background, keyboard);
    expect(keyboard.keys.filter((_, k) => over[k]).map((key) => key.midi)).toEqual([60, 62]);
  });

  it('un bloque de una negra marca la negra', () => {
    const { keyboard, background } = keyboardOf(BASE);
    const over = blocksOverKeys(draw(BASE, { blocks: [66] }), background, keyboard);
    expect(keyboard.keys.filter((_, k) => over[k]).map((key) => key.midi)).toEqual([66]);
  });
});

describe('de los cuadros a notas', () => {
  const FPS = 20;

  /** Melodía de prueba: [midi, cuadro donde empieza, cuadros que dura]. */
  function frames(notes: [number, number, number][], total: number, lead: number, options: { lit?: boolean; blocks?: boolean } = {}): Paint[] {
    return Array.from({ length: total }, (_, f) => ({
      lit: options.lit === false ? [] : notes.filter(([, start, length]) => f >= start && f < start + length).map(([midi]) => midi),
      // El bloque pasa por encima del teclado `lead` cuadros antes de que la tecla se encienda
      blocks: options.blocks === false ? [] : notes.filter(([, start, length]) => f >= start - lead && f < start - lead + length).map(([midi]) => midi),
    }));
  }

  const MELODY: [number, number, number][] = [
    [60, 10, 8],
    [62, 20, 8],
    [64, 30, 8],
    [65, 40, 4],
    [67, 46, 12],
    [61, 60, 4],
  ];

  function read(paints: Paint[], scene: Scene = BASE) {
    const all = video(scene, paints);
    const sample = all.filter((_, f) => f % 3 === 0);
    const background = medianFrame(sample);
    const keyboard = tuneFallRows(findKeyboards(background, rowActivity(sample, background))[0], sample, background);
    return detectNotes(
      all.map((frame) => readFrame(frame, background, keyboard)),
      keyboard.keys,
      FPS,
    );
  }

  it('con teclas que se encienden y bloques: cada nota con su momento y su duración', () => {
    const notes = read(frames(MELODY, 70, 2));
    expect(notes.map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 61]);
    notes.forEach((note, i) => {
      // Medio cuadro antes del primero en que se ve encendida: se encendió en algún momento desde el anterior
      expect(note.start).toBeCloseTo((MELODY[i][1] - 0.5) / FPS, 5);
      expect(note.duration).toBeCloseTo(MELODY[i][2] / FPS, 5);
    });
  });

  it('si el video no enciende algunas teclas, las saca de los bloques, corridas a cuando suenan', () => {
    const paints = frames(MELODY, 70, 2);
    // La tecla del Mi (64) no se enciende nunca
    paints.forEach((paint) => (paint.lit = paint.lit!.filter((midi) => midi !== 64)));
    const notes = read(paints);
    expect(notes.map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 61]);
    expect(notes[2].start).toBeCloseTo((30 - 0.5) / FPS, 5);
  });

  it('solo con bloques (sin teclas encendidas) también lee la melodía', () => {
    const notes = read(frames(MELODY, 70, 2, { lit: false }));
    expect(notes.map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 61]);
  });

  it('una nota repetida es dos notas', () => {
    const notes = read(frames([[60, 10, 6], [60, 18, 6]], 40, 2));
    expect(notes.map((note) => [note.midi, Math.round(note.start * FPS)])).toEqual([
      [60, 10],
      [60, 18],
    ]);
  });

  it('una nota repetida con la tecla encendida todo el tiempo también es dos notas (los bloques las separan)', () => {
    const paints: Paint[] = Array.from({ length: 40 }, (_, f) => ({
      lit: f >= 10 && f < 30 ? [60] : [],
      blocks: (f >= 8 && f < 14) || (f >= 18 && f < 24) ? [60] : [],
    }));
    const notes = read(paints);
    expect(notes.map((note) => [note.midi, Math.round(note.start * FPS)])).toEqual([
      [60, 10],
      [60, 20],
    ]);
    // La primera dura hasta que llega la segunda, no las dos juntas
    expect(Math.round(notes[0].duration * FPS)).toBeLessThanOrEqual(10);
  });

  it('un destello blanco sobre la tecla que suena no marca a las vecinas: los bloques se leen más arriba', () => {
    const paints = frames(MELODY, 70, 2).map((paint) => ({ ...paint, glow: paint.lit }));
    const all = video(BASE, paints);
    const sample = all.filter((_, f) => f % 3 === 0);
    const background = medianFrame(sample);
    const [found] = findKeyboards(background, rowActivity(sample, background));
    const keyboard = tuneFallRows(found, sample, background);
    // Arriba del destello (14 px), donde solo pasan los bloques
    expect(Math.max(...fallRows(keyboard))).toBeLessThan(BASE.top - 14);
    expect(keyboard.colorBlocks).toBe(true);
    expect(read(paints).map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 61]);
  });

  it('sin destello y con bloques blancos, los bloques se siguen leyendo justo encima del teclado', () => {
    const scene = BASE;
    const sample = video(scene, [{ blocks: [60], color: [250, 250, 250] }, {}, { blocks: [64], color: [250, 250, 250] }, {}]);
    const background = medianFrame(sample);
    const [found] = findKeyboards(background, rowActivity(sample, background));
    const tuned = tuneFallRows(found, sample, background);
    expect(tuned.fallGap).toBe(found.fallGap);
    expect(tuned.colorBlocks).toBeUndefined();
  });

  it('una tecla que brilla un instante sin bloque encima (el destello de la vecina) no es una nota', () => {
    const paints = frames(MELODY, 70, 2);
    paints[31].lit = [...paints[31].lit!, 63];
    paints[32].lit = [...paints[32].lit!, 63];
    expect(read(paints).map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 61]);
  });

  it('un corte de escena (todo cambia a la vez) no se lee como acorde', () => {
    const paints = frames(MELODY, 70, 2);
    paints[0] = { flash: true };
    paints[1] = { flash: true };
    paints[69] = { flash: true };
    const notes = read(paints);
    expect(notes.map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 61]);
  });

  it('las notas leídas se convierten en partitura con el arreglo de piano solo', () => {
    // Negras a 120 BPM (10 cuadros = 0.5 s), escala de Do
    const scale: [number, number, number][] = [60, 62, 64, 65, 67, 69, 71, 72].map((midi, i) => [midi, 10 + i * 10, 8]);
    const notes = read(frames(scale, 100, 2));
    const result = arrange(notes, { title: 'Escala', kind: 'piano', level: 'completo', simplify: false });
    expect(result.bpm).toBe(120);
    expect(result.model.right.flatMap((event) => event.midis)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
  });
});

describe('bloques que caen: la zona completa', { timeout: 30_000 }, () => {
  const FPS = 20;
  /** Píxeles por segundo: 6 por cuadro. */
  const SPEED = 120;
  const GREEN: RGB = [110, 200, 40];
  const BLUE: RGB = [90, 150, 245];
  type Note = { midi: number; start: number; duration: number; color?: RGB; cross?: number[]; box?: number; halo?: number };

  /**
   * Cada cuadro con los bloques donde van en ese momento: la orilla de abajo toca el teclado cuando empieza la nota.
   * `videoFps`: el video tiene sus propios cuadros, y al leerlo a 20 por segundo el navegador da el último que ya salió
   * (a 15 por segundo hay cuadros repetidos; a 25, saltos desparejos).
   */
  function movingPaints(notes: Note[], seconds: number, extra: (f: number, t: number) => Partial<Paint> = () => ({}), videoFps?: number): Paint[] {
    return Array.from({ length: Math.round(seconds * FPS) }, (_, f) => {
      const t = videoFps ? Math.floor((f / FPS) * videoFps + 1e-9) / videoFps : f / FPS;
      const falling = notes
        .map((note) => ({
          midi: note.midi,
          bottom: BASE.top - 1 - (note.start - t) * SPEED,
          top: BASE.top - (note.start + note.duration - t) * SPEED,
          color: note.color ?? GREEN,
          label: !note.cross && !note.box && !note.halo,
          halo: note.halo,
          cross: note.cross,
          box: note.box,
        }))
        .filter((block) => block.bottom >= 0 && block.top < BASE.top);
      return { falling, ...extra(f, t) };
    });
  }

  function zoneOf(paints: Paint[]) {
    const all = video(BASE, paints);
    const sample = all.filter((_, f) => f % 3 === 0);
    const background = medianFrame(sample);
    const activity = rowActivity(sample, background);
    const keyboard = tuneFallRows(findKeyboards(background, activity)[0], sample, background);
    return { all, background, keyboard, zone: fallZone(keyboard, activity, background) };
  }

  function readMoving(paints: Paint[]) {
    const { all, background, keyboard, zone } = zoneOf(paints);
    if (!zone) return null;
    return notesFromBlocks(
      all.map((frame) => zoneBlocks(frame, background, keyboard, zone)),
      keyboard,
      zone,
      FPS,
    );
  }

  // Dos Do seguidos y pegados (solo los separa el borde oscuro), corcheas, una blanca y una negra con su letra
  const MELODY: Note[] = [
    { midi: 60, start: 0.5, duration: 0.5 },
    { midi: 60, start: 1.0, duration: 0.5 },
    { midi: 64, start: 1.6, duration: 0.25 },
    { midi: 65, start: 1.9, duration: 0.25 },
    { midi: 67, start: 2.2, duration: 1.0 },
    { midi: 63, start: 3.3, duration: 0.5 },
  ];

  function expectMelody(notes: HeardNote[] | undefined) {
    expect(notes?.map((note) => note.midi)).toEqual(MELODY.map((note) => note.midi));
    notes!.forEach((note, i) => {
      expect(Math.abs(note.start - MELODY[i].start), `inicio de la nota ${i + 1}`).toBeLessThan(0.03);
      expect(Math.abs(note.duration - MELODY[i].duration), `duración de la nota ${i + 1}`).toBeLessThan(0.04);
    });
  }

  it('cada bloque completo da el inicio y la duración exactos, aunque dos notas iguales vayan pegadas', () => {
    const reading = readMoving(movingPaints(MELODY, 4.6));
    expect(reading).not.toBeNull();
    expect(reading!.speed).toBeCloseTo(SPEED / FPS, 1);
    // La letra (clara, con rayitas grises) no parte el bloque ni marca la tecla de al lado
    expectMelody(reading!.notes);
  });

  it('con cuadros desparejos (repetidos o saltados, como en TikTok) cada nota sale una vez y en su lugar', () => {
    for (const videoFps of [15, 25]) {
      const notes = readMoving(movingPaints(MELODY, 4.6, undefined, videoFps))?.notes;
      expect(notes?.map((note) => note.midi), `video a ${videoFps} cuadros por segundo`).toEqual(MELODY.map((note) => note.midi));
      notes!.forEach((note, i) => expect(Math.abs(note.start - MELODY[i].start), `inicio de la nota ${i + 1} a ${videoFps}`).toBeLessThan(0.045));
    }
  });

  it('si la grabación se congela al principio y luego salta, la primera nota se lee igual', () => {
    // Como un video grabado con la computadora ocupada: los primeros 0.6 s repiten el primer cuadro
    const paints = movingPaints(MELODY, 4.6);
    for (let f = 1; f < 12; f++) paints[f] = paints[0];
    const notes = readMoving(paints)?.notes;
    expect(notes?.map((note) => note.midi)).toEqual(MELODY.map((note) => note.midi));
    notes!.forEach((note, i) => expect(Math.abs(note.start - MELODY[i].start), `inicio de la nota ${i + 1}`).toBeLessThan(0.05));
  });

  it('corcheas cortas de la misma tecla, pegadas y con la letra ocupando casi todo el bloque, son una nota cada una', () => {
    const notes: Note[] = [0, 1, 2, 3].map((i) => ({ midi: 62, start: 0.6 + i * 0.125, duration: 0.125 }));
    notes.push({ midi: 67, start: 1.4, duration: 0.5 });
    const reading = readMoving(movingPaints(notes, 3.2));
    expect(reading?.notes.map((note) => note.midi)).toEqual([62, 62, 62, 62, 67]);
    reading!.notes.slice(0, 4).forEach((note, i) => {
      expect(Math.abs(note.start - (0.6 + i * 0.125))).toBeLessThan(0.03);
      expect(Math.abs(note.duration - 0.125)).toBeLessThan(0.04);
    });
  });

  it('un logo que salta de lugar sin caer no es una nota', () => {
    const logo = (f: number) => ({ rects: [{ x0: 260 + (Math.floor(f / 10) % 3) * 60, y0: 40, x1: 280 + (Math.floor(f / 10) % 3) * 60, y1: 60, color: [250, 40, 80] as RGB }] });
    expectMelody(readMoving(movingPaints(MELODY, 4.6, logo))?.notes);
  });

  it('un logo quieto de dos partes al principio del video no es una nota', () => {
    // Como el de TikTok: dos figuras de color una sobre otra, quietas los primeros 1.8 s
    const logo = (_: number, t: number) =>
      t < 1.8
        ? {
            rects: [
              { x0: 30, y0: 60, x1: 70, y1: 72, color: [60, 230, 230] as RGB },
              { x0: 30, y0: 78, x1: 70, y1: 100, color: [240, 50, 120] as RGB },
            ],
          }
        : {};
    expectMelody(readMoving(movingPaints(MELODY, 4.6, logo))?.notes);
  });

  it('un logo quieto de dos partes, separadas justo lo que caen los bloques en unos cuadros, no es una nota', () => {
    // Como el de TikTok, solo en pantalla antes de la música: la parte de arriba queda, unos 4 cuadros después, donde
    // estaba la de abajo (27 px a 6 px por cuadro), así que parece que cayó. Con media fracción de cuadro, sus
    // estimaciones caen entre dos de la otra parte y forman grupo
    const late = MELODY.map((note) => ({ ...note, start: note.start + 2 }));
    const logo = (_: number, t: number) =>
      t < 1.8
        ? {
            rects: [
              { x0: 27, y0: 60, x1: 45, y1: 71, color: [60, 230, 230] as RGB },
              { x0: 27, y0: 87, x1: 45, y1: 98, color: [240, 50, 120] as RGB },
            ],
          }
        : {};
    const notes = readMoving(movingPaints(late, 6.6, logo))?.notes;
    expect(notes?.map((note) => note.midi)).toEqual(late.map((note) => note.midi));
    notes!.forEach((note, i) => expect(Math.abs(note.start - late[i].start), `inicio de la nota ${i + 1}`).toBeLessThan(0.03));
  });

  it('un bloque que crece hacia abajo sin caer, en la animación del final, no es una nota', () => {
    // Como el cierre del video de TikTok: la orilla de arriba se queda y la de abajo baja a la velocidad de caída
    const ending = (f: number, t: number): Partial<Paint> =>
      t >= 4.0 ? { falling: [{ midi: 59, top: 20, bottom: 26 + (f - 4.0 * FPS) * (SPEED / FPS), color: GREEN }] } : {};
    const paints = movingPaints(MELODY, 4.6).map((paint, f) => {
      const extra = ending(f, f / FPS);
      return extra.falling ? { ...paint, falling: [...(paint.falling ?? []), ...extra.falling] } : paint;
    });
    expectMelody(readMoving(paints)?.notes);
  });

  function expectNotes(notes: HeardNote[] | undefined, expected: Note[], tolerance = 0.04) {
    expect(notes?.map((note) => note.midi)).toEqual(expected.map((note) => note.midi));
    notes!.forEach((note, i) => {
      expect(Math.abs(note.start - expected[i].start), `inicio de la nota ${i + 1}`).toBeLessThan(tolerance);
      expect(Math.abs(note.duration - expected[i].duration), `duración de la nota ${i + 1}`).toBeLessThan(tolerance);
    });
  }

  describe('una tecla que suena casi todo el video no desaparece', () => {
    // El Sol se repite sin parar: tiene color en más del 75 % de los cuadros, y por eso parecería parte del fondo
    const held: Note[] = Array.from({ length: 7 }, (_, i) => ({ midi: 67, start: 0.5 + i * 0.6, duration: 0.6 }));
    const others: Note[] = [
      { midi: 60, start: 0.8, duration: 0.5 },
      { midi: 64, start: 1.6, duration: 0.5 },
      { midi: 60, start: 2.6, duration: 0.5 },
      { midi: 64, start: 3.6, duration: 0.5 },
    ];
    const notes = [...held, ...others].sort((a, b) => a.start - b.start || a.midi - b.midi);

    it('con fondo oscuro', () => {
      expectNotes(readMoving(movingPaints(notes, 5.0))?.notes, notes);
    });

    it('con fondo de color', () => {
      const purple = (): Partial<Paint> => ({ back: [70, 30, 130] });
      expectNotes(readMoving(movingPaints(notes, 5.0, purple))?.notes, notes);
    });
  });

  it('una nota que suena más de la mitad del video no se confunde con el fondo', () => {
    // El Sol se ve casi todo el tiempo en su columna: la mediana de los cuadros sería el color del bloque
    const notes: Note[] = [
      { midi: 67, start: 0.5, duration: 3.4 },
      { midi: 60, start: 0.6, duration: 0.5 },
      { midi: 64, start: 1.3, duration: 0.5 },
      { midi: 60, start: 2.0, duration: 0.5 },
      { midi: 64, start: 2.8, duration: 0.5 },
    ];
    expectNotes(readMoving(movingPaints(notes, 4.6))?.notes, notes);
  });

  it('una letra con contorno oscuro que cruza el centro del bloque no lo parte', () => {
    // Como una «E» blanca con borde: tres rayas oscuras por el centro y el color del bloque a los lados
    const notes: Note[] = [
      { midi: 62, start: 0.5, duration: 0.5, cross: [4, 8, 12] },
      { midi: 62, start: 1.0, duration: 0.5, cross: [4, 8, 12] },
      { midi: 65, start: 1.6, duration: 0.4, cross: [4, 8, 12] },
      { midi: 67, start: 2.1, duration: 1.0, cross: [4, 8, 12] },
    ];
    expectNotes(readMoving(movingPaints(notes, 4.0))?.notes, notes);
  });

  it('una cajita de letra más alta que ancha, abajo del bloque, es parte del bloque', () => {
    // Gris y blanca, sin color, de 30 filas con teclas de 24 px de ancho
    const notes: Note[] = [
      { midi: 60, start: 0.5, duration: 0.5, box: 30 },
      { midi: 60, start: 1.0, duration: 0.5, box: 30 },
      { midi: 64, start: 1.6, duration: 0.6, box: 30 },
    ];
    expectNotes(readMoving(movingPaints(notes, 3.6))?.notes, notes);
  });

  it('una franja clara arriba, como una partitura que corre, termina la zona de caída', () => {
    // Blanca, con notas grises y un cursor azul que se mueven de lado; los bloques pasan por detrás
    const strip = (f: number): Partial<Paint> => ({
      rects: [
        { x0: 0, y0: 0, x1: 480, y1: 50, color: [245, 245, 245] },
        { x0: (f * 7) % 470, y0: 8, x1: ((f * 7) % 470) + 6, y1: 42, color: [70, 70, 70] },
        { x0: (f * 3) % 470, y0: 0, x1: ((f * 3) % 470) + 8, y1: 50, color: [120, 170, 240] },
      ],
    });
    const paints = movingPaints(MELODY, 4.6, strip);
    expect(zoneOf(paints).zone!.top).toBeGreaterThanOrEqual(50);
    expectMelody(readMoving(paints)?.notes);
  });

  it('una raya clara encima del teclado (donde suenan las notas) no termina la zona de caída', () => {
    // Como en el video de Spider-Man: unas filas arriba del teclado, más gruesa que una raya de 3 filas
    const line = (): Partial<Paint> => ({ rects: [{ x0: 0, y0: 164, x1: 480, y1: 170, color: [90, 90, 90] }] });
    const paints = movingPaints(MELODY, 4.6, line);
    expect(zoneOf(paints).zone!.top).toBeLessThan(20);
    expectMelody(readMoving(paints)?.notes);
  });

  it('una nota larga se lee completa aunque su orilla de abajo se atore unas filas arriba del final de la zona', () => {
    // Como cuando un destello chico encima del teclado tapa la punta del bloque que ya está sonando
    const keys = [60, 62, 64].map((midi, i) => ({ x: 20 + i * 24, y: 0, halfWidth: 10, black: false, pitchClass: midi % 12, midi }));
    const keyboard: Keyboard = { top: 202, blackBottom: 260, keys, whiteWidth: 24, score: 1 };
    const zone = { top: 0, bottom: 199 };
    const notes: Note[] = [
      { midi: 60, start: 1.0, duration: 2.0 },
      { midi: 62, start: 0.8, duration: 0.5 },
      { midi: 64, start: 1.4, duration: 0.5 },
      { midi: 62, start: 2.0, duration: 0.5 },
      { midi: 64, start: 2.6, duration: 0.5 },
    ];
    const frames = Array.from({ length: Math.round(4.5 * FPS) }, (_, f) =>
      notes
        .map((note) => {
          const t = f / FPS;
          const bottom = Math.round(keyboard.top - 1 - (note.start - t) * SPEED);
          const top = Math.round(keyboard.top - (note.start + note.duration - t) * SPEED);
          return { key: keys.findIndex((key) => key.midi === note.midi), top: Math.max(0, top), bottom: Math.min(196, bottom), hue: 95 };
        })
        .filter((block) => block.bottom >= 0 && block.top <= 196 && block.top <= block.bottom),
    );
    const reading = notesFromBlocks(frames, keyboard, zone, FPS);
    const long = reading?.notes.find((note) => note.midi === 60);
    expect(long).toBeDefined();
    expect(Math.abs(long!.start - 1.0)).toBeLessThan(0.04);
    expect(Math.abs(long!.duration - 2.0)).toBeLessThan(0.06);
  });

  describe('un halo alrededor del bloque no adelanta la nota', () => {
    // 10 filas de luz a 6 px por cuadro: como en los videos con brillo, unos 80 ms antes si se tomara como bloque
    const spaced = (color?: RGB): Note[] => [
      { midi: 60, start: 0.5, duration: 0.5, halo: 10, color },
      { midi: 64, start: 1.3, duration: 0.5, halo: 10, color },
      { midi: 67, start: 2.1, duration: 0.8, halo: 10, color },
      { midi: 60, start: 3.2, duration: 0.5, halo: 10, color },
    ];

    it('con bloques de color', () => {
      expectNotes(readMoving(movingPaints(spaced(), 4.4))?.notes, spaced());
    });

    it('con bloques blancos', () => {
      const white = spaced([242, 242, 242]);
      expectNotes(readMoving(movingPaints(white, 4.4))?.notes, white);
    });
  });

  it('un bloque largo sigue cayendo aunque el video oscurezca la fila por donde entra', () => {
    // Como en un video real: la primera fila conserva poco más de la mitad de la luz, y queda cortado por arriba varios segundos
    const long: Note[] = [
      { midi: 60, start: 2.2, duration: 3 },
      { midi: 64, start: 5.6, duration: 0.6 },
    ];
    const fadeTop = [0.58, 0.68, 0.74, 0.8, 0.84, 0.88, 0.92, 0.96];
    expectNotes(readMoving(movingPaints(long, 7, () => ({ fadeTop })))?.notes, long);
  });

  describe('bloques sin color', () => {
    const WHITE: RGB = [242, 242, 242];
    const GRAY: RGB = [184, 184, 184];

    it('los blancos y grises se leen como bloques: inicio y duración exactos', () => {
      const notes = MELODY.map((note, i) => ({ ...note, color: i % 2 ? GRAY : WHITE }));
      const reading = readMoving(movingPaints(notes, 4.6));
      expect(reading).not.toBeNull();
      expectNotes(reading!.notes, notes);
      expect(reading!.handsByColor).toBe(false);
    });

    it('una nota blanca que suena casi todo el video no desaparece', () => {
      const held: Note[] = Array.from({ length: 7 }, (_, i) => ({ midi: 67, start: 0.5 + i * 0.6, duration: 0.6, color: WHITE }));
      const others: Note[] = [
        { midi: 60, start: 0.8, duration: 0.5, color: WHITE },
        { midi: 64, start: 1.6, duration: 0.5, color: GRAY },
        { midi: 60, start: 2.6, duration: 0.5, color: WHITE },
        { midi: 64, start: 3.6, duration: 0.5, color: GRAY },
      ];
      const notes = [...held, ...others].sort((a, b) => a.start - b.start || a.midi - b.midi);
      expectNotes(readMoving(movingPaints(notes, 5.0))?.notes, notes);
    });

    it('en un video de bloques de color, un letrero blanco que cae sigue sin ser nota', () => {
      const sign = (_: number, t: number): Partial<Paint> => ({ falling: [{ midi: 72, top: t * SPEED - 20, bottom: t * SPEED, color: WHITE }] });
      const paints = movingPaints(MELODY, 4.6).map((paint, f) => ({ ...paint, falling: [...(paint.falling ?? []), ...(sign(f, f / FPS).falling ?? [])] }));
      expectMelody(readMoving(paints)?.notes);
    });
  });

  it('con el destello blanco sobre la tecla que suena, se lee igual', () => {
    const glow = (_: number, t: number) => ({ glow: MELODY.filter((note) => t >= note.start && t < note.start + note.duration).map((note) => note.midi) });
    expectMelody(readMoving(movingPaints(MELODY, 4.6, glow))?.notes);
  });

  it('las manos salen del color de los bloques, aunque una nota de la izquierda quede arriba del Do central', () => {
    const notes: Note[] = [
      { midi: 48, start: 0.5, duration: 1.0, color: BLUE },
      { midi: 55, start: 1.5, duration: 1.0, color: BLUE },
      { midi: 60, start: 2.6, duration: 0.5, color: BLUE },
      { midi: 64, start: 0.5, duration: 0.5 },
      { midi: 67, start: 1.0, duration: 0.5 },
      { midi: 72, start: 1.5, duration: 0.5 },
      { midi: 59, start: 2.0, duration: 0.5 },
    ];
    const reading = readMoving(movingPaints(notes, 3.8));
    expect(reading?.handsByColor).toBe(true);
    const handOf = (midi: number) => reading!.notes.find((note) => note.midi === midi)?.hand;
    expect([48, 55, 60].map(handOf)).toEqual(['left', 'left', 'left']);
    expect([64, 67, 72, 59].map(handOf)).toEqual(['right', 'right', 'right', 'right']);
    // Y la partitura las respeta: el Do central va en la izquierda y el Si3 en la derecha
    const score = arrange(reading!.notes, { title: 'Manos', kind: 'piano', level: 'completo', simplify: false, bpm: 120, exact: true });
    expect(score.model.left.flatMap((event) => event.midis)).toContain(60);
    expect(score.model.right.flatMap((event) => event.midis)).toContain(59);
  });

  it('el reloj de los cuadros corrige un cuadro repetido sin desviarse a la larga', () => {
    // Medido con un redondeo que suma un 2 % de más en cada cuadro, y con el cuadro 50 repetido (no avanzó)
    const measured: number[] = [0];
    for (let f = 1; f < 200; f++) measured.push(measured[f - 1] + (f === 50 ? 0 : 1.02));
    const steady = steadyClock(measured);
    // A la larga sigue a los cuadros pedidos (sin el 2 % que se acumulaba)
    expect(Math.abs(steady[190] - 190)).toBeLessThan(1);
    // Y el cuadro repetido sigue en el mismo instante que el anterior
    expect(steady[50] - steady[49]).toBeLessThan(0.15);
    expect(steady[51] - steady[50]).toBeGreaterThan(0.9);
  });

  it('con un solo color no inventa manos', () => {
    expect(handsByColor(MELODY.map((note) => ({ hue: 95, midi: note.midi })))).toBeNull();
  });

  it('si los bloques no caen (siempre en el mismo lugar), no hay lectura por bloques', () => {
    const paints: Paint[] = Array.from({ length: 40 }, (_, f) => ({ blocks: f % 10 < 6 ? [60] : [64] }));
    expect(readMoving(paints)).toBeNull();
  });

  describe('el video completo, como lo lee la app', () => {
    const sourceOf = (paints: Paint[], scene = BASE): FrameSource => {
      const frames = video(scene, paints);
      return { seconds: frames.length / FPS, frame: async (t) => frames[Math.min(frames.length - 1, Math.max(0, Math.round(t * FPS)))] };
    };
    const readAll = (paints: Paint[]) => readFrames(sourceOf(paints), () => {});
    const later = (seconds: number, notes = MELODY) => notes.map((note) => ({ ...note, start: note.start + seconds }));

    it('una intro y un final en blanco (sin teclado a la vista) no cambian lo que se lee', async () => {
      const notes = later(1.5);
      const paints = movingPaints(notes, 7).map((paint, f) => (f < 24 || f >= 124 ? { flash: true } : paint));
      const reading = await readAll(paints);
      expect(reading.keyboards[0].byBlocks).toBe(true);
      expect(reading.keyboards[0].keyboard.colorBlocks).toBe(true);
      expect(reading.changingBackground).toBe(false);
      expectNotes(reading.keyboards[0].notes, notes);
    });

    it('una marca de agua quieta en la zona no atrasa las notas que siguen a un silencio', async () => {
      const notes = [...MELODY, ...later(6)];
      const mark = () => ({ rects: [{ x0: 300, y0: 50, x1: 340, y1: 62, color: [240, 60, 90] as RGB }] });
      const reading = await readAll(movingPaints(notes, 10.6, mark));
      expectNotes(reading.keyboards[0].notes, notes);
    });

    it('con la barra del programa tapando el principio de la zona, las notas largas que entran por debajo se leen', async () => {
      // Como la barra de Synthesia: casi del color del fondo, así que la zona sigue, pero los bloques no se ven tras ella
      const bar = () => ({ rects: [{ x0: 0, y0: 0, x1: BASE.width, y1: 25, color: [58, 58, 64] as RGB }] });
      const notes: Note[] = [
        { midi: 60, start: 1.6, duration: 1.2 },
        { midi: 64, start: 3.2, duration: 1.2 },
        { midi: 67, start: 4.8, duration: 1.2 },
        { midi: 62, start: 6.2, duration: 0.25 },
        { midi: 65, start: 6.6, duration: 1.2 },
      ];
      const reading = await readAll(movingPaints(notes, 8.4, bar));
      expectNotes(reading.keyboards[0].notes, notes, 0.05);
    });

    it('bloques de un color apagado (poca diferencia entre canales) se leen como bloques de color', async () => {
      const dull: RGB = [70, 92, 122];
      const notes = MELODY.map((note) => ({ ...note, color: dull }));
      const reading = await readAll(movingPaints(notes, 4.6, () => ({ back: [40, 40, 46] })));
      expect(reading.keyboards[0].keyboard.dullBlocks).toBe(true);
      expectNotes(reading.keyboards[0].notes, notes);
    });

    it('si la imagen de fondo cambia a lo largo del video, se lee por tramos y avisa', async () => {
      const backs: RGB[] = [
        [30, 30, 36],
        [120, 70, 40],
        [40, 60, 110],
      ];
      const notes = [...MELODY, ...later(4.1), ...later(8.2)];
      const reading = await readAll(movingPaints(notes, 12.6, (_, t) => ({ back: backs[Math.min(2, Math.floor(t / 4.2))] })));
      expect(reading.changingBackground).toBe(true);
      expect(reading.keyboards[0].byBlocks).toBe(true);
      expectNotes(reading.keyboards[0].notes, notes, 0.05);
    });

    it('un teclado con sombra arriba de las blancas (como los dibujados en 3D) se encuentra completo', () => {
      const shaded = video(BASE, [{}, {}, {}]).map((frame) => {
        // Las primeras filas de las teclas blancas, en gris: fila por fila ya no parecen teclado
        for (let y = BASE.top; y < BASE.top + 8; y++) {
          for (let x = 0; x < frame.width; x++) {
            const i = (y * frame.width + x) * 4;
            if (frame.data[i] > 200) frame.data.fill(125, i, i + 3);
          }
        }
        return frame;
      });
      const { keyboard } = keyboardOf(BASE, shaded);
      expect(keyboard.top).toBe(BASE.top);
    });

    it('el nombre de la nota en letras sueltas, pegado debajo del bloque de una tecla negra, es parte del bloque', () => {
      const { background, keyboard, zone } = zoneOf(movingPaints(MELODY, 4.6));
      const key = keyboard.keys.findIndex((item) => item.midi === 61);
      const x = Math.round(keyboard.keys[key].x);
      const strokes = (y0: number) => [
        { x0: x - 3, y0, x1: x - 2, y1: y0 + 8, color: [200, 200, 200] as RGB },
        { x0: x + 2, y0, x1: x + 3, y1: y0 + 8, color: [200, 200, 200] as RGB },
      ];
      const block = { midi: 61, top: 60, bottom: 90, color: BLUE };
      const of = (paint: Paint) => zoneBlocks(draw(BASE, paint), background, keyboard, zone!).filter((item) => item.key === key);
      // Solo el bloque
      const alone = of({ falling: [block] }).map((item) => item.bottom + zone!.top);
      expect(alone).toHaveLength(1);
      expect(Math.abs(alone[0] - 90)).toBeLessThanOrEqual(1);
      // Con las letras debajo: el bloque llega hasta donde terminan
      expect(of({ falling: [block], rects: strokes(92) }).map((item) => item.bottom + zone!.top)).toEqual([99]);
      // Las letras solas (sin bloque encima) no son un bloque
      expect(of({ rects: strokes(92) })).toEqual([]);
    });

    it('sabe en qué cuadros no se ve el teclado y cuánto cambia un cuadro respecto a otro', () => {
      const [plain, flash, playing] = video(BASE, [{}, { flash: true }, { lit: [60, 64, 67], blocks: [60] }]);
      const { keyboard, background } = keyboardOf(BASE);
      expect(keyboardVisible(plain, background, keyboard)).toBe(true);
      expect(keyboardVisible(playing, background, keyboard)).toBe(true);
      expect(keyboardVisible(flash, background, keyboard)).toBe(false);
      expect(changedShare(playing, background, 0, BASE.top - 4)).toBeLessThan(0.05);
      expect(changedShare(flash, background, 0, BASE.top - 4)).toBeGreaterThan(0.95);
    });

    it('lo quieto se quita, pero no una grabación congelada ni una nota que se repite', () => {
      const logo = { key: 3, top: 10, bottom: 20, hue: 0 };
      const falling = (f: number) => ({ key: 7, top: 5 + 6 * f, bottom: 30 + 6 * f, hue: 100 });
      const frames = Array.from({ length: 30 }, (_, f) => [logo, falling(f)]);
      expect(dropStatic(frames).every((blocks) => blocks.length === 1 && blocks[0].key === 7)).toBe(true);
      // Congelada: 15 cuadros idénticos y luego sigue cayendo; el bloque que cae se conserva en todos
      const frozen = Array.from({ length: 30 }, (_, f) => [falling(f < 15 ? 0 : f - 14)]);
      expect(dropStatic(frozen).every((blocks) => blocks.length === 1)).toBe(true);
      // Una nota que se repite cada medio segundo pasa por el mismo lugar, pero no está quieta
      const repeated = Array.from({ length: 40 }, (_, f) => [falling(f % 10)]);
      expect(dropStatic(repeated).every((blocks) => blocks.length === 1)).toBe(true);
    });
  });
});
