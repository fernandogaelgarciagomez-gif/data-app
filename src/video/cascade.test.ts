import { describe, expect, it } from 'vitest';
import { arrange, type HeardNote } from '../mp3/arrange';
import {
  blackKeysInRow,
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
/** Un bloque que cae, en filas del cuadro: con borde oscuro arriba y abajo y, si se pide, su letra en una cajita clara. */
type Falling = { midi: number; top: number; bottom: number; color: RGB; label?: boolean };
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
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) set(x, y, paint.flash ? [250, 250, 250] : [30, 30, 36]);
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
    for (let y = Math.max(0, Math.round(block.top)); y <= Math.min(scene.top - 1, Math.round(block.bottom)); y++) {
      const edge = y === Math.round(block.top) || y === Math.round(block.bottom);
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
      expect(note.start).toBeCloseTo(MELODY[i][1] / FPS, 5);
      expect(note.duration).toBeCloseTo(MELODY[i][2] / FPS, 5);
    });
  });

  it('si el video no enciende algunas teclas, las saca de los bloques, corridas a cuando suenan', () => {
    const paints = frames(MELODY, 70, 2);
    // La tecla del Mi (64) no se enciende nunca
    paints.forEach((paint) => (paint.lit = paint.lit!.filter((midi) => midi !== 64)));
    const notes = read(paints);
    expect(notes.map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 61]);
    expect(notes[2].start).toBeCloseTo(30 / FPS, 5);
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
    expect(tuneFallRows(found, sample, background)).toBe(found);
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
  type Note = { midi: number; start: number; duration: number; color?: RGB };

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
          label: true,
        }))
        .filter((block) => block.bottom >= 0 && block.top < BASE.top);
      return { falling, ...extra(f, t) };
    });
  }

  function readMoving(paints: Paint[]) {
    const all = video(BASE, paints);
    const sample = all.filter((_, f) => f % 3 === 0);
    const background = medianFrame(sample);
    const activity = rowActivity(sample, background);
    const keyboard = tuneFallRows(findKeyboards(background, activity)[0], sample, background);
    const zone = fallZone(keyboard, activity);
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
});
