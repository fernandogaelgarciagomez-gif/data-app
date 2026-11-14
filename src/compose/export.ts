// Exportar partituras (docs/modulos/08-herramientas.md): MusicXML tal cual, MIDI a partir del modelo editable
// y un nombre de archivo que funcione en Windows, macOS y Linux.
import { Midi } from '@tonejs/midi';
import { scoreInfo } from '../import/explain';
import { modelFromParsed, type ScoreModel } from '../import/model';
import { parseScore } from '../score/timeline';

/**
 * Agrega la armadura al principio de la primera pista (la de tempo y compás). @tonejs/midi 2.0.28 la escribe mal
 * (suma 7 al número de sostenidos en lugar de restarlo), así que se inserta a mano: delta 0, FF 59 02, sostenidos, mayor.
 */
function withKeySignature(bytes: Uint8Array, fifths: number): Uint8Array<ArrayBuffer> {
  const track = 14; // el encabezado MThd ocupa 14 bytes; luego viene "MTrk" y su largo (4 bytes)
  const event = [0x00, 0xff, 0x59, 0x02, fifths & 0xff, 0x00];
  const result = new Uint8Array(bytes.length + event.length);
  result.set(bytes.subarray(0, track + 8));
  result.set(event, track + 8);
  result.set(bytes.subarray(track + 8), track + 8 + event.length);
  const view = new DataView(result.buffer);
  view.setUint32(track + 4, view.getUint32(track + 4) + event.length);
  return result;
}

/** Escribe el modelo como archivo MIDI: una pista por mano, en el canal 1. */
export function modelToMidi(model: ScoreModel): Uint8Array<ArrayBuffer> {
  const midi = new Midi();
  midi.header.name = model.title;
  midi.header.setTempo(model.tempo);
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [model.beats, model.beatType] });
  midi.header.update();
  const ppq = midi.header.ppq;
  const hands = [
    { name: 'Mano derecha', events: model.right },
    { name: 'Mano izquierda', events: model.left },
  ].filter((hand) => hand.events.length > 0);
  for (const hand of hands) {
    const track = midi.addTrack();
    track.name = hand.name;
    track.channel = 0;
    for (const event of hand.events) {
      for (const note of event.midis) {
        track.addNote({ midi: note, ticks: Math.round(event.start * ppq), durationTicks: Math.round(event.duration * ppq), velocity: 0.7 });
      }
    }
  }
  return withKeySignature(midi.toArray(), Math.max(-7, Math.min(7, model.fifths)));
}

/** El modelo editable de un MusicXML guardado (para exportarlo a MIDI). */
export function modelFromXml(xml: string, title: string, composer = ''): ScoreModel {
  const info = scoreInfo(xml);
  return modelFromParsed(parseScore(xml), { title, composer, tempo: info.tempo ?? 80, fifths: info.fifths });
}

/** Nombre de archivo sin los caracteres que Windows no acepta. */
export function fileName(title: string, extension: string): string {
  const clean = title
    // oxlint-disable-next-line no-control-regex -- los caracteres de control son justo los que Windows rechaza
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '');
  return `${clean || 'Partitura'}.${extension}`;
}

/** Descarga un archivo generado en el navegador. */
export function download(name: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Algunos navegadores leen el enlace después del clic: se libera un poco más tarde
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const MUSICXML_TYPE = 'application/vnd.recordare.musicxml+xml';
export const MIDI_TYPE = 'audio/midi';
