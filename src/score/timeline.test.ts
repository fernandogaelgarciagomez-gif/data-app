import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTimeline } from './timeline';

const partituras = join(__dirname, '../../public/contenido/partituras');
const read = (file: string) => readFileSync(join(partituras, file), 'utf8');

const wrap = (measures: string) => `<?xml version="1.0"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
<part id="P1">${measures}</part></score-partwise>`;

const note = (step: string, octave: number, duration: number, extra = '') =>
  `<note>${extra.includes('<rest') ? '' : `<pitch><step>${step}</step><octave>${octave}</octave></pitch>`}<duration>${duration}</duration>${extra}</note>`;

describe('parseTimeline con las partituras de la Unidad 2', () => {
  it('lee la Oda a la alegría: 30 notas, empieza en Mi4 con el dedo 3', () => {
    const timeline = parseTimeline(read('oda-alegria-facil.musicxml'));
    expect(timeline).toHaveLength(30);
    expect(timeline[0]).toMatchObject({ midi: 64, startBeats: 0, durationBeats: 1, finger: 3, hand: 'right', measure: 1 });
    // Compás 4: Mi Re Re(blanca)
    expect(timeline.filter((n) => n.measure === 4).map((n) => [n.midi, n.durationBeats])).toEqual([
      [64, 1],
      [62, 1],
      [62, 2],
    ]);
    const last = timeline[timeline.length - 1];
    expect(last).toMatchObject({ midi: 60, startBeats: 30, durationBeats: 2, measure: 8 });
  });

  it('lee las redondas de la escalera: un compás por nota', () => {
    const timeline = parseTimeline(read('u02-l02-escalera.musicxml'));
    expect(timeline.map((n) => n.startBeats)).toEqual([0, 4, 8, 12, 16, 20, 24, 28, 32]);
    expect(timeline.map((n) => n.midi)).toEqual([60, 62, 64, 65, 67, 65, 64, 62, 60]);
  });
});

describe('parseTimeline con casos especiales', () => {
  it('respeta las divisiones, los silencios y los acordes', () => {
    const xml = wrap(`<measure number="1"><attributes><divisions>2</divisions></attributes>
      ${note('C', 4, 2)}${note('', 0, 2, '<rest/>')}${note('E', 4, 4)}${note('G', 4, 4, '<chord/>')}</measure>`);
    const timeline = parseTimeline(xml);
    expect(timeline.map((n) => [n.midi, n.startBeats, n.durationBeats])).toEqual([
      [60, 0, 1],
      [64, 2, 2],
      [67, 2, 2],
    ]);
    expect(timeline[1].chordId).toBe(timeline[2].chordId);
    expect(timeline[0].chordId).toBeUndefined();
  });

  it('pone el pentagrama 2 en la mano izquierda y maneja backup', () => {
    const xml = wrap(`<measure number="1"><attributes><divisions>1</divisions></attributes>
      ${note('C', 5, 4, '<staff>1</staff>')}<backup><duration>4</duration></backup>${note('C', 3, 4, '<staff>2</staff>')}</measure>`);
    const timeline = parseTimeline(xml);
    expect(timeline.map((n) => [n.midi, n.startBeats, n.hand])).toEqual([
      [48, 0, 'left'],
      [72, 0, 'right'],
    ]);
  });

  it('une las notas con ligadura de valor', () => {
    const xml = wrap(`<measure number="1"><attributes><divisions>1</divisions></attributes>
      ${note('C', 4, 2)}${note('D', 4, 2, '<tie type="start"/>')}</measure>
      <measure number="2">${note('D', 4, 2, '<tie type="stop"/>')}${note('E', 4, 2)}</measure>`);
    const timeline = parseTimeline(xml);
    expect(timeline.map((n) => [n.midi, n.startBeats, n.durationBeats])).toEqual([
      [60, 0, 2],
      [62, 2, 4],
      [64, 6, 2],
    ]);
  });

  it('rechaza un archivo que no es MusicXML', () => {
    expect(() => parseTimeline('<score-partwise><part>')).toThrow();
  });
});
