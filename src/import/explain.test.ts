// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseScore } from '../score/timeline';
import { detectChord, difficulty, explainScore, keyText, meterText, scoreInfo, tempoText } from './explain';

const read = (file: string) => readFileSync(join(__dirname, '../../public/contenido/partituras', file), 'utf8');

describe('explicación automática', () => {
  it('lee título, autor, tempo y armadura', () => {
    expect(scoreInfo(read('minueto-en-sol.musicxml'))).toEqual({ title: 'Minueto en Sol', composer: 'Christian Petzold', tempo: 72, fifths: 1, mode: 'major' });
  });

  it('explica la tonalidad, el compás y el tempo', () => {
    expect(keyText(1, 'major')).toBe('Está en Sol mayor: se toca Fa♯ en toda la pieza.');
    expect(keyText(-2, 'major')).toBe('Está en Si♭ mayor: se tocan Si♭ y Mi♭ en toda la pieza.');
    expect(keyText(0, 'minor')).toContain('La menor');
    expect(meterText(3, 4)).toContain('como un vals');
    expect(tempoText(72)).toContain('Adagio');
  });

  it('reconoce acordes en cifrado americano', () => {
    expect(detectChord([60, 64, 67])).toBe('C');
    expect(detectChord([57, 60, 64])).toBe('Am');
    expect(detectChord([55, 59, 62, 65])).toBe('G7');
    expect(detectChord([64, 67, 72])).toBe('C'); // inversión: la raíz no es el bajo
    expect(detectChord([60, 62])).toBeNull();
  });

  it('dice la posición de la mano y la dificultad de una partitura del contenido', () => {
    const xml = read('u04-l04-dos-manos.musicxml');
    const parsed = parseScore(xml);
    const explanation = explainScore(xml, parsed, 'do-re-mi');
    expect(explanation.hands[0]).toBe('Mano derecha: de Do4 a Sol4. Cabe en una posición de cinco dedos, con el pulgar en Do4.');
    expect(explanation.hands[1]).toContain('Mano izquierda');
    expect(explanation.symbols.map((symbol) => symbol.name)).toContain('Digitación');
    expect(explanation.level).toBeGreaterThanOrEqual(1);
    expect(difficulty(parseScore(read('u02-l03-negras.musicxml')), 60, 0)).toBe(1);
    // Dos manos juntas no son un acorde: la pieza a dos manos de la Unidad 4 no pasa de 2
    expect(difficulty(parsed, 60, 0)).toBeLessThanOrEqual(2);
    expect(difficulty(parseScore(read('vals-de-las-terceras.musicxml')), 72, 0)).toBeGreaterThanOrEqual(2);
  });

  it('con repeticiones, cada compás se explica una vez y se reconocen staccato, matices y repetición', () => {
    const xml = read('despedida-de-bit.musicxml');
    const explanation = explainScore(xml, parseScore(xml), 'do-re-mi');
    expect(explanation.chords.map((item) => item.measure)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(explanation.symbols.map((symbol) => symbol.name)).toEqual(expect.arrayContaining(['Staccato', 'Matices', 'Barra de repetición']));
  });

  it('encuentra las ligaduras de una partitura que las usa', () => {
    const xml = read('u04-l02-ligaduras.musicxml');
    expect(explainScore(xml, parseScore(xml), 'abc').symbols.map((symbol) => symbol.name)).toContain('Ligadura de valor');
  });
});
