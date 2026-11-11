// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { Midi } from '@tonejs/midi';
import { describe, expect, it } from 'vitest';
import { parseScore } from '../score/timeline';
import { midiToModel, notesToHands } from './midi';
import { modelFromParsed, normalizeEvents, spell, splitDuration, toMusicXml, type ScoreModel } from './model';
import { unzipMxl } from './mxl';

const base: Omit<ScoreModel, 'right' | 'left'> = { title: 'Prueba', composer: 'Data', tempo: 80, beats: 4, beatType: 4, fifths: 0 };

describe('modelo y MusicXML', () => {
  it('parte duraciones en figuras escribibles', () => {
    expect(splitDuration(4).map((part) => part.beats)).toEqual([4]);
    expect(splitDuration(2.5).map((part) => part.beats)).toEqual([2, 0.5]);
    expect(splitDuration(1.75).map((part) => part.beats)).toEqual([1.5, 0.25]);
  });

  it('nombra con sostenidos o con bemoles según la armadura', () => {
    expect(spell(61)).toEqual({ step: 'C', alter: 1, octave: 4 });
    expect(spell(70, -1)).toEqual({ step: 'B', alter: -1, octave: 4 });
  });

  it('sin armadura, un pasaje con Si♭, Mi♭ y La♭ va con bemoles y un Sol♯ suelto sigue con sostenido', () => {
    const model: ScoreModel = {
      ...base,
      right: [
        // Compases 1–2: La menor con Sol♯
        ...[69, 71, 72, 68, 69, 64, 69, 71].map((midi, i) => ({ start: i, duration: 1, midis: [midi] })),
        // Compases 5–6: La♭ mayor
        ...[68, 70, 72, 73, 75, 72, 70, 68].map((midi, i) => ({ start: 16 + i, duration: 1, midis: [midi] })),
      ],
      left: [],
    };
    const xml = toMusicXml(model);
    const measure = (n: number) => xml.split(`<measure number="${n}">`)[1].split('</measure>')[0];
    expect(measure(1)).toContain('<step>G</step><alter>1</alter>');
    expect(measure(5)).toContain('<step>A</step><alter>-1</alter>');
    expect(measure(5)).toContain('<step>B</step><alter>-1</alter>');
    expect(measure(6)).toContain('<step>E</step><alter>-1</alter>');
    // Y al leerla de vuelta suenan las mismas teclas
    expect(parseScore(xml).notes.map((note) => note.midi)).toEqual(model.right.flatMap((event) => event.midis));
  });

  it('escribe tresillos con su marca y la app los vuelve a leer en su lugar', () => {
    const at = [0, 2 / 3, 4 / 3, 2, 2.5, 3];
    const model: ScoreModel = { ...base, right: at.map((start, i) => ({ start, duration: i < 3 ? 2 / 3 : 0.5, midis: [72 + i] })), left: [] };
    const xml = toMusicXml(model);
    expect(xml.match(/<time-modification>/g)?.length).toBe(4); // la del medio se parte en dos corcheas de tresillo ligadas
    expect(parseScore(xml).notes.map((note) => Math.round(note.startBeats * 12) / 12)).toEqual(at.map((start) => Math.round(start * 12) / 12));
  });

  it('une notas con el mismo inicio y recorta las encimadas', () => {
    expect(
      normalizeEvents([
        { start: 0, duration: 2, midis: [60] },
        { start: 0, duration: 1, midis: [64] },
        { start: 1, duration: 1, midis: [62] },
      ]),
    ).toEqual([
      { start: 0, duration: 1, midis: [60, 64] },
      { start: 1, duration: 1, midis: [62] },
    ]);
  });

  it('escribe un MusicXML que la app vuelve a leer igual, con silencios y ligaduras al cruzar la barra', () => {
    const model: ScoreModel = {
      ...base,
      right: [
        { start: 1, duration: 1, midis: [60] },
        { start: 3, duration: 2, midis: [64, 67] }, // cruza al compás 2
      ],
      left: [{ start: 0, duration: 4, midis: [48] }],
    };
    const xml = toMusicXml(model);
    const parsed = parseScore(xml);
    expect(parsed.measures).toHaveLength(2);
    expect(parsed.notes.map((note) => [note.midi, note.startBeats, note.durationBeats, note.hand])).toEqual([
      [48, 0, 4, 'left'],
      [60, 1, 1, 'right'],
      [64, 3, 2, 'right'],
      [67, 3, 2, 'right'],
    ]);
    expect(xml).toContain('<tie type="start"/>');
    expect(xml).toContain('<rest/>');
  });

  it('una sola mano grave va en clave de Fa', () => {
    const xml = toMusicXml({ ...base, right: [], left: [{ start: 0, duration: 4, midis: [43] }] });
    expect(xml).toContain('<sign>F</sign>');
    expect(xml).not.toContain('<staves>');
  });

  it('del MusicXML al modelo y de vuelta, sin perder notas', () => {
    const xml = readFileSync(join(__dirname, '../../public/contenido/partituras/u04-l04-dos-manos.musicxml'), 'utf8');
    const parsed = parseScore(xml);
    const model = modelFromParsed(parsed, { title: 'Dos manos', composer: 'Data', tempo: 60, fifths: 0 });
    const again = parseScore(toMusicXml(model));
    expect(again.notes.map((note) => [note.midi, note.startBeats, note.durationBeats])).toEqual(
      parsed.notes.map((note) => [note.midi, note.startBeats, note.durationBeats]),
    );
  });
});

describe('MIDI', () => {
  it('cuantiza a semicorcheas, separa manos en el Do central y agrupa acordes', () => {
    const hands = notesToHands([
      { midi: 60, startBeats: 0.02, durationBeats: 0.97 },
      { midi: 64, startBeats: 0.04, durationBeats: 0.9 },
      { midi: 48, startBeats: 0, durationBeats: 2 },
      { midi: 62, startBeats: 1.1, durationBeats: 0.4 },
    ]);
    expect(hands.right).toEqual([
      { start: 0, duration: 1, midis: [60, 64] },
      { start: 1, duration: 0.5, midis: [62] },
    ]);
    expect(hands.left).toEqual([{ start: 0, duration: 2, midis: [48] }]);
  });

  it('lee un archivo MIDI con tempo, compás y notas, sin la batería', () => {
    const midi = new Midi();
    midi.header.setTempo(90);
    midi.header.timeSignatures.push({ ticks: 0, timeSignature: [3, 4] });
    const ppq = midi.header.ppq;
    const piano = midi.addTrack();
    [60, 62, 64].forEach((note, i) => piano.addNote({ midi: note, ticks: i * ppq, durationTicks: ppq }));
    const drums = midi.addTrack();
    drums.channel = 9;
    drums.addNote({ midi: 36, ticks: 0, durationTicks: ppq });
    const model = midiToModel(midi.toArray().buffer as ArrayBuffer, 'Escala');
    expect(model).toMatchObject({ title: 'Escala', tempo: 90, beats: 3, beatType: 4 });
    expect(model.right.map((event) => event.midis[0])).toEqual([60, 62, 64]);
    expect(model.left).toEqual([]);
  });
});

/** Arma un ZIP mínimo con archivos comprimidos (deflate). */
function makeZip(files: Record<string, string>): ArrayBuffer {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const data = deflateRawSync(encoder.encode(content));
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, 8, true);
    lv.setUint32(18, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, 8, true);
    cv.setUint32(20, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(10, centrals.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const all = new Uint8Array(offset + centralSize + 22);
  let position = 0;
  for (const part of [...locals, ...centrals, end]) {
    all.set(part, position);
    position += part.length;
  }
  return all.buffer;
}

describe('MusicXML comprimido (.mxl)', () => {
  it('saca la partitura que indica container.xml', async () => {
    const zip = makeZip({
      'META-INF/container.xml': '<container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>',
      'score.xml': '<score-partwise>hola</score-partwise>',
    });
    expect(await unzipMxl(zip)).toBe('<score-partwise>hola</score-partwise>');
  });

  it('rechaza un archivo que no es ZIP', async () => {
    await expect(unzipMxl(new TextEncoder().encode('no soy un zip, solo texto suelto para la prueba').buffer as ArrayBuffer)).rejects.toThrow('dañado');
  });
});
