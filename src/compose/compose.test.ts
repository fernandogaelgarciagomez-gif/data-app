// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { midiToModel } from '../import/midi';
import { toMusicXml, type ScoreModel } from '../import/model';
import { composedBars, composeModel, legato, playedToBeats, type PlayedNote } from './compose';
import { fileName, modelFromXml, modelToMidi } from './export';

// A 60 BPM una negra dura 1000 ms: el tiempo 1 del primer compás grabado está en 5000 ms
const clock = { startPerf: 5000, stopPerf: 20000, bpm: 60, latencyMs: 0 };
const options = { title: 'Prueba', tempo: 60, beats: 4, grid: 0.5 };

describe('grabación', () => {
  it('pasa de milisegundos a negras y descarta lo tocado durante el conteo', () => {
    const played: PlayedNote[] = [
      { midi: 60, on: 2000, off: 2500 }, // en el conteo
      { midi: 62, on: 4900, off: 5800 }, // un poco antes del 1: cuenta en el 1
      { midi: 64, on: 6000, off: 7000 },
    ];
    expect(playedToBeats(played, clock)).toEqual([
      { midi: 62, startBeats: 0, durationBeats: expect.closeTo(0.8, 6) },
      { midi: 64, startBeats: 1, durationBeats: 1 },
    ]);
  });

  it('resta la latencia calibrada y termina al detener las notas que seguían sonando', () => {
    const notes = playedToBeats([{ midi: 60, on: 7080, off: null }], { ...clock, latencyMs: 80, stopPerf: 9080 });
    expect(notes).toEqual([{ midi: 60, startBeats: 2, durationBeats: 2 }]);
  });

  it('alarga hasta la siguiente nota cuando se suelta la tecla justo antes (legato), pero respeta los silencios', () => {
    const result = legato([
      { midi: 60, startBeats: 0, durationBeats: 0.8 }, // hueco de 0.2: legato
      { midi: 62, startBeats: 1, durationBeats: 0.4 }, // hueco de 0.6: es un silencio
      { midi: 64, startBeats: 2, durationBeats: 1 },
    ]);
    expect(result.map((note) => note.durationBeats)).toEqual([1, 0.4, 1]);
  });

  it('el legato se revisa por mano: un bajo largo no se corta por la melodía', () => {
    const result = legato([
      { midi: 48, startBeats: 0, durationBeats: 3.8 },
      { midi: 64, startBeats: 0, durationBeats: 0.9 },
      { midi: 65, startBeats: 1, durationBeats: 0.9 },
      { midi: 48, startBeats: 4, durationBeats: 1 },
    ]);
    expect(result.find((note) => note.midi === 48 && note.startBeats === 0)?.durationBeats).toBe(4);
    expect(result.find((note) => note.midi === 64)?.durationBeats).toBe(1);
  });
});

describe('composición', () => {
  it('cuantiza a la figura más corta y reparte en dos manos', () => {
    const model = composeModel(
      [
        { midi: 60, startBeats: 0.05, durationBeats: 0.9 },
        { midi: 48, startBeats: 0.02, durationBeats: 1.9 },
        { midi: 64, startBeats: 1.08, durationBeats: 0.45 },
        { midi: 67, startBeats: 1.52, durationBeats: 0.4 },
      ],
      options,
    );
    expect(model.right).toEqual([
      { start: 0, duration: 1, midis: [60] },
      { start: 1, duration: 0.5, midis: [64] },
      { start: 1.5, duration: 0.5, midis: [67] },
    ]);
    expect(model.left).toEqual([{ start: 0, duration: 2, midis: [48] }]);
    expect(composedBars(model)).toBe(1);
  });

  it('con la negra como figura más corta, las corcheas se juntan en un solo tiempo', () => {
    const model = composeModel(
      [
        { midi: 60, startBeats: 0, durationBeats: 1 },
        { midi: 62, startBeats: 1.1, durationBeats: 1 },
      ],
      { ...options, grid: 1 },
    );
    expect(model.right.map((event) => [event.start, event.duration])).toEqual([
      [0, 1],
      [1, 1],
    ]);
  });

  it('agrupa en acorde las notas tocadas casi juntas', () => {
    const model = composeModel(
      [
        { midi: 60, startBeats: 0, durationBeats: 2 },
        { midi: 64, startBeats: 0.06, durationBeats: 2 },
        { midi: 67, startBeats: 0.1, durationBeats: 2 },
      ],
      options,
    );
    expect(model.right).toEqual([{ start: 0, duration: 2, midis: [60, 64, 67] }]);
  });

  it('no escribe los compases vacíos del principio', () => {
    const model = composeModel([{ midi: 60, startBeats: 8.1, durationBeats: 1 }], options);
    expect(model.right).toEqual([{ start: 0, duration: 1, midis: [60] }]);
  });

  it('pone la armadura de la tonalidad que se tocó', () => {
    // Escala de Sol mayor de ida y vuelta, con Fa sostenido
    const scale = [67, 69, 71, 72, 74, 76, 78, 79, 78, 76, 74, 72, 71, 69, 67];
    const model = composeModel(
      scale.map((midi, i) => ({ midi, startBeats: i, durationBeats: i === scale.length - 1 ? 2 : 0.9 })),
      options,
    );
    expect(model.fifths).toBe(1);
  });

  it('sin notas, la partitura queda vacía', () => {
    const model = composeModel([], options);
    expect(model.right).toEqual([]);
    expect(model.left).toEqual([]);
    expect(composedBars(model)).toBe(0);
  });
});

describe('exportar', () => {
  const model: ScoreModel = {
    title: 'Mi vals',
    composer: 'Alumno',
    tempo: 90,
    beats: 3,
    beatType: 4,
    fifths: -1,
    right: [
      { start: 0, duration: 1, midis: [65] },
      { start: 1, duration: 2, midis: [69, 72] },
    ],
    left: [{ start: 0, duration: 3, midis: [41] }],
  };

  it('escribe un MIDI que la app vuelve a leer igual', () => {
    const bytes = modelToMidi(model);
    const back = midiToModel(bytes.buffer, 'Mi vals');
    expect(back.tempo).toBe(90);
    expect([back.beats, back.beatType]).toEqual([3, 4]);
    expect(back.fifths).toBe(-1);
    expect(back.right).toEqual(model.right);
    expect(back.left).toEqual(model.left);
  });

  it('del MusicXML guardado al modelo, para exportarlo a MIDI', () => {
    const back = modelFromXml(toMusicXml(model), 'Mi vals', 'Alumno');
    expect(back.right).toEqual(model.right);
    expect(back.left).toEqual(model.left);
    expect(back.tempo).toBe(90);
    expect(back.fifths).toBe(-1);
  });

  it('el nombre del archivo no lleva caracteres que Windows no acepta', () => {
    expect(fileName('Mi canción: "versión 2"?', 'mid')).toBe('Mi canción versión 2.mid');
    expect(fileName('  ...  ', 'musicxml')).toBe('Partitura.musicxml');
    expect(fileName('Fin.', 'mid')).toBe('Fin.mid');
  });
});
