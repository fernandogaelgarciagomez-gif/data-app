import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KEYBOARD_RANGES } from '../music/notes';
import type { Lesson } from './content';
import { createPruebalo, earGoal, earRound, matchesSpec, nextReadingNote, parseSpec, pruebaloNoteOn, readingPool, targetsForAll, type PruebaloStep } from './notes';

const K61 = KEYBOARD_RANGES[61];

/** Toca una lista de notas y devuelve el último resultado. */
function play(step: PruebaloStep, notes: { midi: number; velocity?: number; held?: number[] }[]) {
  let state = createPruebalo();
  let last: ReturnType<typeof pruebaloNoteOn> | null = null;
  for (const note of notes) {
    last = pruebaloNoteOn(step, state, note.midi, note.velocity ?? 80, note.held ?? [], K61);
    state = last.state;
  }
  return last!;
}

describe('notas de las lecciones', () => {
  it('lee nombres con y sin octava, enarmonías y cualquier tecla', () => {
    expect(matchesSpec(parseSpec('C4'), 60)).toBe(true);
    expect(matchesSpec(parseSpec('C4'), 72)).toBe(false);
    expect(matchesSpec(parseSpec('C'), 72)).toBe(true);
    expect(matchesSpec(parseSpec('Bb'), 70)).toBe(true);
    expect(matchesSpec(parseSpec('A#4'), 70)).toBe(true);
    expect(matchesSpec(parseSpec('E4/w'), 64)).toBe(true);
    expect(matchesSpec(parseSpec('*'), 23)).toBe(true);
  });

  it('esperado: en orden; una nota equivocada no avanza', () => {
    const step = { esperado: ['C4', 'D4', 'E4'] };
    expect(play(step, [{ midi: 60 }, { midi: 62 }, { midi: 64 }]).outcome).toBe('done');
    const wrong = play(step, [{ midi: 60 }, { midi: 65 }]);
    expect(wrong).toMatchObject({ outcome: 'wrong', reason: 'nota', state: { index: 1, errors: 1 } });
  });

  it('avisa si tocaste el nombre correcto en otra octava', () => {
    expect(play({ esperado: ['C4'] }, [{ midi: 72 }])).toMatchObject({ outcome: 'wrong', reason: 'octava' });
  });

  it('algunaDe: basta una', () => {
    expect(play({ algunaDe: ['*'] }, [{ midi: 40 }]).outcome).toBe('done');
    expect(play({ algunaDe: ['C', 'G'] }, [{ midi: 67 }]).outcome).toBe('done');
  });

  it('todas: todos los La del teclado de 61 teclas, en cualquier orden', () => {
    const step = { todas: ['A'] };
    expect(targetsForAll(step, K61)).toEqual([45, 57, 69, 81, 93]);
    expect(play(step, [93, 45, 69, 57].map((midi) => ({ midi }))).outcome).toBe('progress');
    expect(play(step, [93, 45, 69, 57, 81].map((midi) => ({ midi }))).outcome).toBe('done');
  });

  it('rango: las teclas de fuera no cuentan', () => {
    const step: PruebaloStep = { algunaDe: ['*'], rango: ['C2', 'B2'] };
    expect(play(step, [{ midi: 60 }]).outcome).toBe('ignored');
    expect(play(step, [{ midi: 40 }]).outcome).toBe('done');
  });

  it('acorde: todas presionadas a la vez', () => {
    const step = { acorde: ['C3', 'C4'] };
    expect(play(step, [{ midi: 48 }]).outcome).toBe('progress');
    expect(play(step, [{ midi: 60, held: [48] }]).outcome).toBe('done');
  });

  it('fuerza: suave ≤ 55 y fuerte ≥ 85', () => {
    expect(play({ algunaDe: ['C4'], fuerza: 'suave' }, [{ midi: 60, velocity: 90 }])).toMatchObject({ outcome: 'wrong', reason: 'suave' });
    expect(play({ algunaDe: ['C4'], fuerza: 'suave' }, [{ midi: 60, velocity: 40 }]).outcome).toBe('done');
    expect(play({ algunaDe: ['C4'], fuerza: 'fuerte' }, [{ midi: 60, velocity: 70 }])).toMatchObject({ outcome: 'wrong', reason: 'fuerte' });
  });

  it('lectura: solo teclas blancas del rango y nunca la misma dos veces seguidas', () => {
    const pool = readingPool(['C4', 'G4']);
    expect(pool).toEqual([60, 62, 64, 65, 67]);
    expect(nextReadingNote(pool, 60, () => 0)).toBe(62);
  });

  it('oído: el intervalo sube desde una nota de Do4 a Sol4; meta del 80 %', () => {
    expect(earRound(['5J'], () => 0)).toEqual({ root: 60, code: '5J', top: 67 });
    expect(earRound(['2M', '8J'], () => 0.99)).toEqual({ root: 67, code: '8J', top: 79 });
    expect(earGoal(10)).toBe(8);
    expect(earGoal(10, 6)).toBe(6);
  });

  it('todas las notas escritas en las lecciones se pueden leer', () => {
    const dir = join(__dirname, '../../public/contenido/lecciones');
    for (const file of readdirSync(dir)) {
      const lesson = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Lesson;
      for (const step of lesson.pasos) {
        if (step.tipo !== 'pruebalo') continue;
        for (const note of [...(step.esperado ?? []), ...(step.algunaDe ?? []), ...(step.todas ?? []), ...(step.acorde ?? [])]) {
          expect(() => parseSpec(note), `${file}: ${note}`).not.toThrow();
        }
      }
    }
  });
});
