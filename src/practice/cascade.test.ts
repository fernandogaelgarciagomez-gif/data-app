// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { parseScore, type ExpectedNote } from '../score/timeline';
import { layoutKeys } from '../ui/VirtualKeyboard';
import {
  BLOCK_GAP_PX,
  blockHeight,
  blockState,
  cascadeBlocks,
  cascadePixelsPerBeat,
  easeBeat,
  isOwnHand,
  labelFontSize,
  labelLayout,
  liveVerdicts,
  MIN_BLOCK_PX,
  visibleBeats,
} from './cascade';
import { gradePerformance } from './grader';

const KEYS = layoutKeys(36, 96);

function note(midi: number, startBeats: number, durationBeats = 1, hand: ExpectedNote['hand'] = 'right'): ExpectedNote {
  return { id: `${midi}-${startBeats}`, midi, startBeats, durationBeats, hand, measure: 1 };
}

describe('cascadeBlocks', () => {
  it('pone cada nota en la columna de su tecla', () => {
    const { blocks, outOfRange } = cascadeBlocks([note(60, 0, 2), note(61, 2)], KEYS);
    const c4 = KEYS.find((key) => key.midi === 60)!;
    const cSharp4 = KEYS.find((key) => key.midi === 61)!;
    expect(outOfRange).toBe(0);
    expect(blocks[0]).toMatchObject({ midi: 60, black: false, left: c4.left, width: c4.width, startBeats: 0, durationBeats: 2 });
    expect(blocks[1]).toMatchObject({ midi: 61, black: true, left: cSharp4.left, width: cSharp4.width });
  });

  it('cuenta aparte las notas que no caben en el teclado', () => {
    const { blocks, outOfRange } = cascadeBlocks([note(20, 0), note(60, 1), note(108, 2)], KEYS);
    expect(blocks.map((block) => block.midi)).toEqual([60]);
    expect(outOfRange).toBe(2);
  });

  it('las barras de todo el contenido tienen id único, también con repeticiones', () => {
    const folder = 'public/contenido/partituras';
    for (const file of readdirSync(folder).filter((name) => name.endsWith('.musicxml'))) {
      const { notes } = parseScore(readFileSync(`${folder}/${file}`, 'utf-8'));
      const ids = cascadeBlocks(notes, layoutKeys(21, 108)).blocks.map((block) => block.id);
      expect(new Set(ids).size, file).toBe(ids.length);
    }
  }, 20_000); // recorre las 72 partituras: con todas las pruebas a la vez pasa de 5 s
});

describe('labelFontSize', () => {
  it('usa el tamaño completo si hay espacio: hasta 14 px', () => {
    expect(labelFontSize('Do', 37, 40)).toBe(14);
  });

  it('achica el nombre para que quepa', () => {
    const size = labelFontSize('Sol♯', 22, 40)!;
    expect(size).toBeLessThan(14);
    expect(size * 4 * 0.62).toBeLessThanOrEqual(22);
  });

  it('el nombre más largo cabe en una tecla negra de 61 teclas', () => {
    expect(labelFontSize('Sol♯', 19, 40)).not.toBeNull();
  });

  it('no lo muestra si ni achicado cabe a lo ancho', () => {
    expect(labelFontSize('Re♯', 13, 40)).toBeNull();
  });

  it('no lo muestra en una nota muy corta', () => {
    expect(labelFontSize('Do', 37, 7)).toBeNull();
  });

  it('la marca del resultado también cuenta', () => {
    expect(labelFontSize('Mi', 14, 40)).not.toBeNull();
    expect(labelFontSize('Mi ✓', 14, 40)).toBeNull();
  });
});

describe('labelLayout', () => {
  it('en un renglón cuando cabe', () => {
    expect(labelLayout('Sol', 30, 40)).toMatchObject({ lines: ['Sol'] });
  });

  it('en una tecla negra angosta pone el sostenido abajo', () => {
    const layout = labelLayout('Sol♯', 15, 40)!;
    expect(layout.lines).toEqual(['Sol', '♯']);
    expect(layout.size * 3 * 0.62).toBeLessThanOrEqual(15);
  });

  it('sin sostenido o sin alto para dos renglones, no hay nombre', () => {
    expect(labelLayout('Sol', 8, 40)).toBeNull();
    expect(labelLayout('Sol♯', 15, 12)).toBeNull();
  });
});

describe('cascadePixelsPerBeat', () => {
  it('dos compases a la vista cuando las notas son largas', () => {
    expect(cascadePixelsPerBeat(400, 4, 1)).toBe(50);
  });

  it('se estira para que la nota más corta mida al menos lo mínimo', () => {
    const perBeat = cascadePixelsPerBeat(200, 4, 0.5);
    expect(blockHeight(0.5, perBeat)).toBeGreaterThanOrEqual(MIN_BLOCK_PX);
    expect(0.5 * perBeat - BLOCK_GAP_PX).toBeGreaterThanOrEqual(MIN_BLOCK_PX);
  });

  it('el Tamaño agranda las notas, sin dejar menos de dos negras a la vista', () => {
    expect(cascadePixelsPerBeat(400, 4, 1, 1.3)).toBeCloseTo(65);
    expect(cascadePixelsPerBeat(100, 4, 0.25, 1.6)).toBe(50);
  });

  it('un adorno muy corto no estira toda la cascada', () => {
    expect(cascadePixelsPerBeat(400, 4, 0.05)).toBe(cascadePixelsPerBeat(400, 4, 0.25));
  });
});

describe('blockHeight', () => {
  it('deja una separación entre notas seguidas y nunca baja del mínimo', () => {
    expect(blockHeight(1, 60)).toBe(60 - BLOCK_GAP_PX);
    expect(blockHeight(0.1, 60)).toBe(MIN_BLOCK_PX);
  });
});

describe('blockState', () => {
  it('distingue lo que pasó, lo que toca y lo que viene', () => {
    expect(blockState({ startBeats: 1 }, 2)).toBe('played');
    expect(blockState({ startBeats: 2 }, 2)).toBe('current');
    expect(blockState({ startBeats: 3 }, 2)).toBe('upcoming');
  });

  it('no se confunde con el redondeo de los tiempos', () => {
    expect(blockState({ startBeats: 1 / 3 + 1 / 3 + 1 / 3 }, 1)).toBe('current');
  });
});

describe('visibleBeats', () => {
  it('muestra dos compases', () => {
    expect(visibleBeats(4)).toBe(8);
    expect(visibleBeats(3)).toBe(6);
  });

  it('se queda en un rango cómodo', () => {
    expect(visibleBeats(1)).toBe(6);
    expect(visibleBeats(12)).toBe(12);
  });
});

describe('easeBeat', () => {
  it('se acerca al destino sin pasarse', () => {
    const next = easeBeat(0, 4, 50);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(4);
  });

  it('también regresa, al volver al inicio', () => {
    const next = easeBeat(4, 0, 50);
    expect(next).toBeLessThan(4);
    expect(next).toBeGreaterThan(0);
  });

  it('llega exacto, para que la nota quede sobre la línea', () => {
    expect(easeBeat(3.9995, 4, 16)).toBe(4);
  });

  it('un cuadro muy largo no se pasa de largo', () => {
    expect(easeBeat(0, 4, 60_000)).toBe(4);
  });
});

describe('liveVerdicts', () => {
  // A 60 BPM, una negra por segundo: notas en 0, 1000 y 2000 ms
  const notes = [note(60, 0), note(62, 1), note(64, 2)];

  it('no marca como omitida una nota que apenas viene', () => {
    const { notes: graded } = gradePerformance(notes, [{ midi: 60, t: 0 }], { bpm: 60, startMs: 0 });
    const verdicts = liveVerdicts(graded, 100, 250);
    expect(verdicts.get('60-0')).toBe('on-time');
    expect(verdicts.has('62-1')).toBe(false);
    expect(verdicts.has('64-2')).toBe(false);
  });

  it('la marca como omitida cuando ya pasó su oportunidad', () => {
    const { notes: graded } = gradePerformance(notes, [{ midi: 60, t: 0 }], { bpm: 60, startMs: 0 });
    const verdicts = liveVerdicts(graded, 1300, 250);
    expect(verdicts.get('62-1')).toBe('missed');
    expect(verdicts.has('64-2')).toBe(false);
  });

  it('una nota equivocada se marca de inmediato', () => {
    const { notes: graded } = gradePerformance(notes, [{ midi: 61, t: 1000 }], { bpm: 60, startMs: 0 });
    expect(liveVerdicts(graded, 1000, 250).get('62-1')).toBe('wrong');
  });
});

describe('isOwnHand', () => {
  it('con ambas manos, todas son del alumno', () => {
    expect(isOwnHand('left', 'both')).toBe(true);
  });

  it('con una mano, la otra la toca la app', () => {
    expect(isOwnHand('right', 'right')).toBe(true);
    expect(isOwnHand('left', 'right')).toBe(false);
  });
});
