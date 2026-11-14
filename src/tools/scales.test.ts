import { describe, expect, it } from 'vitest';
import { isBlackKey } from '../music/notes';
import { SCALES, createScaleRun, findScale, scaleNoteOn, scalePulse, scaleResult, scaleSequence, scaleStart, scaleUp, type ScaleHand } from './scales';

const HANDS: ScaleHand[] = ['der', 'izq'];
const midis = (id: string, hand: ScaleHand) => scaleUp(findScale(id), hand).map((note) => note.midi);

describe('escalas y arpegios', () => {
  it('ofrece las 12 mayores, 7 menores naturales, 7 armónicas y 9 arpegios', () => {
    expect(SCALES.filter((scale) => scale.kind === 'mayor')).toHaveLength(12);
    expect(SCALES.filter((scale) => scale.kind === 'menor')).toHaveLength(7);
    expect(SCALES.filter((scale) => scale.kind === 'menor-armonica')).toHaveLength(7);
    expect(SCALES.filter((scale) => scale.kind.startsWith('arpegio'))).toHaveLength(9);
    expect(new Set(SCALES.map((scale) => scale.id)).size).toBe(SCALES.length);
  });

  it('Do mayor son las teclas blancas de Do a Do, con la digitación de siempre', () => {
    expect(midis('mayor-0', 'der')).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect(scaleUp(findScale('mayor-0'), 'der').map((note) => note.finger)).toEqual([1, 2, 3, 1, 2, 3, 4, 5]);
    expect(midis('mayor-0', 'izq')).toEqual([48, 50, 52, 53, 55, 57, 59, 60]);
    expect(scaleUp(findScale('mayor-0'), 'izq').map((note) => note.finger)).toEqual([5, 4, 3, 2, 1, 3, 2, 1]);
  });

  it('La menor natural usa solo teclas blancas y Sol mayor lleva Fa sostenido', () => {
    expect(midis('menor-9', 'der').every((midi) => !isBlackKey(midi))).toBe(true);
    expect(midis('mayor-7', 'der')).toContain(78);
  });

  it('la menor armónica sube la séptima nota medio tono: La menor armónica lleva Sol sostenido', () => {
    expect(midis('menor-armonica-9', 'der')).toEqual([57, 59, 60, 62, 64, 65, 68, 69]);
    expect(findScale('menor-armonica-9').name).toBe('La menor armónica');
  });

  it('los arpegios son fundamental, tercera, quinta y octava', () => {
    expect(midis('arpegio-mayor-0', 'der')).toEqual([60, 64, 67, 72]);
    expect(midis('arpegio-menor-9', 'der')).toEqual([57, 60, 64, 69]);
  });

  it('cada digitación tiene un dedo por nota, del 1 al 5', () => {
    for (const scale of SCALES) {
      for (const hand of HANDS) {
        const up = scaleUp(scale, hand);
        expect(scale.fingers[hand], scale.name).toHaveLength(up.length);
        expect(up.every((note) => note.finger >= 1 && note.finger <= 5), scale.name).toBe(true);
      }
    }
  });

  it('el pulgar nunca cae en una tecla negra', () => {
    for (const scale of SCALES) {
      for (const hand of HANDS) {
        const thumbOnBlack = scaleUp(scale, hand).filter((note) => note.finger === 1 && isBlackKey(note.midi));
        expect(thumbOnBlack, `${scale.name}, mano ${hand}`).toEqual([]);
      }
    }
  });

  it('en las escalas, cada dedo se usa una vez por posición: el mismo dedo no toca dos notas seguidas', () => {
    for (const scale of SCALES) {
      for (const hand of HANDS) {
        const fingers = scale.fingers[hand];
        const repeated = fingers.some((finger, i) => i > 0 && finger === fingers[i - 1]);
        expect(repeated, `${scale.name}, mano ${hand}`).toBe(false);
      }
    }
  });

  it('todas caben en un teclado de 61 teclas y la izquierda va una octava abajo', () => {
    for (const scale of SCALES) {
      expect(scaleStart(scale, 'izq')).toBe(scaleStart(scale, 'der') - 12);
      for (const hand of HANDS) {
        const notes = scaleUp(scale, hand).map((note) => note.midi);
        expect(Math.min(...notes)).toBeGreaterThanOrEqual(36);
        expect(Math.max(...notes)).toBeLessThanOrEqual(96);
      }
    }
  });

  it('la práctica sube y baja sin repetir la nota de arriba, con los mismos dedos', () => {
    const sequence = scaleSequence(findScale('mayor-0'), 'der');
    expect(sequence.map((note) => note.midi)).toEqual([60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60]);
    expect(sequence.map((note) => note.finger)).toEqual([1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1]);
  });
});

describe('práctica de una escala', () => {
  const notes = scaleSequence(findScale('arpegio-mayor-0'), 'der');

  it('avanza con la nota correcta y termina limpia', () => {
    let run = createScaleRun(notes);
    notes.forEach((note, i) => {
      run = scaleNoteOn(run, note.midi, 1000 + i * 500);
    });
    expect(run.index).toBe(notes.length);
    expect(scaleResult(run)).toEqual({ precision: 1, errors: 0, clean: true, ms: 3000 });
  });

  it('una tecla equivocada cuenta un error, se marca y no avanza', () => {
    let run = createScaleRun(notes);
    run = scaleNoteOn(run, 60, 0);
    run = scaleNoteOn(run, 65, 100);
    expect(run).toMatchObject({ index: 1, errors: 1, wrong: 65 });
    run = scaleNoteOn(run, 64, 200);
    expect(run).toMatchObject({ index: 2, wrong: null });
  });

  it('el reloj arranca con la primera nota correcta, y la precisión baja con los errores', () => {
    let run = createScaleRun(notes);
    run = scaleNoteOn(run, 61, 50);
    expect(run.startedAt).toBeNull();
    notes.forEach((note, i) => {
      run = scaleNoteOn(run, note.midi, 1000 + i * 100);
    });
    const result = scaleResult(run);
    expect(result?.clean).toBe(false);
    expect(result?.precision).toBeCloseTo(7 / 8);
    expect(result?.ms).toBe(600);
  });

  it('sin terminar no hay resultado, y después de terminar ya no cuenta nada', () => {
    let run = createScaleRun(notes);
    expect(scaleResult(run)).toBeNull();
    for (const note of notes) run = scaleNoteOn(run, note.midi, 0);
    expect(scaleNoteOn(run, 61, 10)).toBe(run);
    expect(run.times).toHaveLength(notes.length);
  });
});

describe('scalePulse', () => {
  const windows = { onTime: 100, late: 250 };

  it('cuenta las notas que cayeron con el pulso, una por pulso', () => {
    // Pulsos cada 1000 ms desde 5000: dos notas a tiempo, una 300 ms tarde y una 200 ms antes
    expect(scalePulse([5010, 6050, 7300, 7800], 5000, 1000, windows)).toEqual({ onTime: 2, total: 4 });
  });

  it('sirve con cualquier pulso de referencia, también uno posterior a las notas', () => {
    expect(scalePulse([5000, 6000], 9000, 1000, windows)).toEqual({ onTime: 2, total: 2 });
    expect(scalePulse([], 0, 1000, windows)).toEqual({ onTime: 0, total: 0 });
  });
});
