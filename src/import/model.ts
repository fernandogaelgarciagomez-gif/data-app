// Partitura editable (docs/modulos/06-importar.md): lo que sale de un MIDI y lo que corrige el editor.
// Es más sencilla que MusicXML: por cada mano, eventos con inicio, duración (en negras) y notas.
import type { ParsedScore } from '../score/timeline';

export type ScoreEvent = { start: number; duration: number; midis: number[] };

export type ScoreModel = {
  title: string;
  composer: string;
  tempo: number;
  beats: number;
  beatType: number;
  /** Sostenidos (positivo) o bemoles (negativo) de la armadura. */
  fifths: number;
  right: ScoreEvent[];
  left: ScoreEvent[];
};

type Figure = { beats: number; type: string; dot: boolean; triplet?: boolean };

/** Duraciones que se pueden escribir con una sola figura, de mayor a menor, en negras. */
const FIGURES: Figure[] = [
  { beats: 4, type: 'whole', dot: false },
  { beats: 3, type: 'half', dot: true },
  { beats: 2, type: 'half', dot: false },
  { beats: 1.5, type: 'quarter', dot: true },
  { beats: 1, type: 'quarter', dot: false },
  { beats: 0.75, type: 'eighth', dot: true },
  { beats: 0.5, type: 'eighth', dot: false },
  { beats: 0.25, type: '16th', dot: false },
];
/** Tresillos dentro de un tiempo: tres corcheas (o una negra y una corchea) en el lugar de dos. */
const TRIPLET_FIGURES: Figure[] = [
  { beats: 2 / 3, type: 'quarter', dot: false, triplet: true },
  { beats: 1 / 3, type: 'eighth', dot: false, triplet: true },
];

/** La rejilla más fina: semicorcheas (y tercios de tiempo para los tresillos). */
export const GRID = 0.25;
const DIVISIONS = 12; // divisiones por negra en el MusicXML que se escribe: alcanza para semicorcheas y tresillos

export function quantize(beats: number, grid = GRID): number {
  return Math.round(beats / grid) * grid;
}

const onQuarterGrid = (beats: number) => Math.abs(beats * 4 - Math.round(beats * 4)) < 1e-6;

/** Al cuarto o al tercio de tiempo más cercano: así se conservan los tresillos que ya trae la partitura. */
export function snapBeats(beats: number): number {
  const quarter = quantize(beats, 0.25);
  const third = quantize(beats, 1 / 3);
  return Math.abs(beats - quarter) <= Math.abs(beats - third) + 1e-9 ? quarter : third;
}

/** Parte una duración en figuras escribibles (se unen con ligadura de valor). Un pedazo de tresillo dura menos de un tiempo. */
export function splitDuration(beats: number): Figure[] {
  const parts: Figure[] = [];
  let rest = quantize(beats, 1 / 12);
  const figures = onQuarterGrid(rest) ? FIGURES : TRIPLET_FIGURES;
  while (rest > 1e-9) {
    const figure = figures.find((item) => item.beats <= rest + 1e-9);
    if (!figure) break;
    parts.push(figure);
    rest = quantize(rest - figure.beats, 1 / 12);
  }
  return parts;
}

const SHARP_NAMES = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
const SHARP_ALTER = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const FLAT_NAMES = ['C', 'D', 'D', 'E', 'E', 'F', 'G', 'G', 'A', 'A', 'B', 'B'];
const FLAT_ALTER = [0, -1, 0, -1, 0, 0, -1, 0, -1, 0, -1, 0];

/** Nombre de la nota para MusicXML: con sostenidos, o con bemoles si la armadura tiene bemoles (o si se pide). */
export function spell(midi: number, fifths = 0, preferFlats = false): { step: string; alter: number; octave: number } {
  const pc = midi % 12;
  const flats = fifths < 0 || (fifths === 0 && preferFlats);
  return {
    step: (flats ? FLAT_NAMES : SHARP_NAMES)[pc],
    alter: (flats ? FLAT_ALTER : SHARP_ALTER)[pc],
    octave: Math.floor(midi / 12) - 1,
  };
}

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Ordena, recorta encimados dentro de una mano y quita eventos vacíos o fuera de la rejilla. */
export function normalizeEvents(events: ScoreEvent[]): ScoreEvent[] {
  const sorted = events
    .filter((event) => event.midis.length > 0 && event.duration >= GRID - 1e-9)
    .map((event) => {
      const start = snapBeats(event.start);
      return { ...event, start, duration: Math.max(GRID, snapBeats(event.start + event.duration) - start) };
    })
    .sort((a, b) => a.start - b.start);
  const merged: ScoreEvent[] = [];
  for (const event of sorted) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(last.start - event.start) < 1e-9) {
      last.midis = [...new Set([...last.midis, ...event.midis])].sort((a, b) => a - b);
      last.duration = Math.max(last.duration, event.duration);
      continue;
    }
    if (last && last.start + last.duration > event.start + 1e-9) last.duration = Math.max(GRID, event.start - last.start);
    merged.push({ start: event.start, duration: event.duration, midis: [...event.midis].sort((a, b) => a - b) });
  }
  return merged;
}

type Piece = { duration: number; midis: number[]; tieStart: boolean; tieStop: boolean; figure: Figure; tuplet?: 'start' | 'stop' | 'both' };

/** Reparte los eventos de una mano en compases, con silencios en los huecos y ligaduras al cruzar la barra. */
function measuresFor(events: ScoreEvent[], measureBeats: number, count: number): Piece[][] {
  const measures: Piece[][] = Array.from({ length: count }, () => []);
  let cursor = 0;
  // Una nota (o un silencio) partida en figuras; las partes de una nota van unidas con ligadura de valor. Si empieza
  // o termina en un tresillo, se parte también en el tiempo: cada tresillo queda dentro de su tiempo.
  const push = (from: number, length: number, midis: number[]) => {
    const end = from + length;
    const cuts = new Set<number>();
    for (let bar = Math.floor(from / measureBeats) + 1; bar * measureBeats < end - 1e-9; bar++) cuts.add(bar * measureBeats);
    if (!onQuarterGrid(from) && Math.ceil(from - 1e-9) < end - 1e-9) cuts.add(Math.ceil(from - 1e-9));
    if (!onQuarterGrid(end) && Math.floor(end + 1e-9) > from + 1e-9) cuts.add(Math.floor(end + 1e-9));
    const points = [from, ...[...cuts].sort((a, b) => a - b), end];
    const pieces: { index: number; figure: Figure }[] = [];
    for (let i = 0; i + 1 < points.length; i++) {
      const index = Math.floor(points[i] / measureBeats + 1e-9);
      for (const figure of splitDuration(points[i + 1] - points[i])) pieces.push({ index, figure });
    }
    const sounding = midis.length > 0;
    pieces.forEach((piece, i) =>
      measures[piece.index]?.push({ duration: piece.figure.beats, figure: piece.figure, midis, tieStop: sounding && i > 0, tieStart: sounding && i < pieces.length - 1 }),
    );
  };
  for (const event of events) {
    if (event.start > cursor + 1e-9) push(cursor, event.start - cursor, []);
    push(event.start, event.duration, event.midis);
    cursor = event.start + event.duration;
  }
  if (cursor < count * measureBeats - 1e-9) push(cursor, count * measureBeats - cursor, []);
  // El corchete del tresillo: empieza en la primera figura de tresillo y cierra al completar un tiempo
  for (const measure of measures) {
    let open = false;
    let sum = 0;
    for (const piece of measure) {
      if (!piece.figure.triplet) {
        open = false;
        sum = 0;
        continue;
      }
      const starts = !open;
      open = true;
      sum += piece.duration;
      const closes = Math.abs(sum - Math.round(sum)) < 1e-6;
      piece.tuplet = starts && closes ? 'both' : starts ? 'start' : closes ? 'stop' : undefined;
      if (closes) {
        open = false;
        sum = 0;
      }
    }
  }
  return measures;
}

/**
 * Sin armadura, ¿este compás va con bemoles? Si alrededor (el compás de antes, este y el siguiente) suenan al menos dos
 * de Si♭, Mi♭ y La♭ y ningún Fa♯, es un pasaje en tonalidad de bemoles: La♭ se lee mejor que Sol♯. Un Sol♯ suelto
 * (La menor) sigue con sostenido.
 */
function flatsAround(events: ScoreEvent[], measure: number, measureBeats: number): boolean {
  const from = (measure - 1) * measureBeats;
  const to = (measure + 2) * measureBeats;
  const classes = new Set<number>();
  for (const event of events) if (event.start < to && event.start + event.duration > from) for (const midi of event.midis) classes.add(midi % 12);
  return [10, 3, 8].filter((pc) => classes.has(pc)).length >= 2 && !classes.has(6);
}

function pieceXml(piece: Piece, fifths: number, staff: number | null, voice: number, preferFlats = false): string {
  const figure = piece.figure;
  const common = (extra: string) =>
    `        <duration>${Math.round(piece.duration * DIVISIONS)}</duration>\n${extra}        <voice>${voice}</voice>\n        <type>${figure.type}</type>\n${
      figure.dot ? '        <dot/>\n' : ''
    }${figure.triplet ? '        <time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>\n' : ''}${
      staff ? `        <staff>${staff}</staff>\n` : ''
    }`;
  const tuplet =
    piece.tuplet === 'both'
      ? '<tuplet type="start" bracket="yes"/><tuplet type="stop"/>'
      : piece.tuplet === 'start'
        ? '<tuplet type="start" bracket="yes"/>'
        : piece.tuplet === 'stop'
          ? '<tuplet type="stop"/>'
          : '';
  if (piece.midis.length === 0) return `      <note>\n        <rest/>\n${common('')}${tuplet ? `        <notations>${tuplet}</notations>\n` : ''}      </note>`;
  return piece.midis
    .map((midi, i) => {
      const { step, alter, octave } = spell(midi, fifths, preferFlats);
      const ties =`${piece.tieStop ? '        <tie type="stop"/>\n' : ''}${piece.tieStart ? '        <tie type="start"/>\n' : ''}`;
      const tied = [piece.tieStop ? '<tied type="stop"/>' : '', piece.tieStart ? '<tied type="start"/>' : '', i === 0 ? tuplet : ''].join('');
      return `      <note>\n${i > 0 ? '        <chord/>\n' : ''}        <pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${octave}</octave></pitch>\n${common(
        ties,
      )}${tied ? `        <notations>${tied}</notations>\n` : ''}      </note>`;
    })
    .join('\n');
}

/** Escribe el modelo como MusicXML (gran pentagrama si hay dos manos). */
export function toMusicXml(model: ScoreModel): string {
  const right = normalizeEvents(model.right);
  const left = normalizeEvents(model.left);
  const measureBeats = model.beats * (4 / model.beatType);
  const end = Math.max(measureBeats, ...[...right, ...left].map((event) => event.start + event.duration));
  const count = Math.max(1, Math.ceil(end / measureBeats - 1e-9));
  const twoHands = left.length > 0 && right.length > 0;
  // Una sola mano: clave de Fa si casi todo está abajo del Do central
  const only = right.length > 0 ? right : left;
  const lowOnly = !twoHands && only.flatMap((event) => event.midis).filter((midi) => midi < 60).length > only.flatMap((event) => event.midis).length / 2;
  const staves = twoHands
    ? [
        { events: right, staff: 1, voice: 1 },
        { events: left, staff: 2, voice: 5 },
      ]
    : [{ events: only, staff: null, voice: 1 }];
  const perStaff = staves.map((item) => measuresFor(item.events, measureBeats, count));

  const measures = Array.from({ length: count }, (_, m) => {
    const parts = [`    <measure number="${m + 1}">`];
    if (m === 0) {
      const clefs = twoHands
        ? '        <staves>2</staves>\n        <clef number="1"><sign>G</sign><line>2</line></clef>\n        <clef number="2"><sign>F</sign><line>4</line></clef>'
        : lowOnly
          ? '        <clef><sign>F</sign><line>4</line></clef>'
          : '        <clef><sign>G</sign><line>2</line></clef>';
      parts.push(
        '      <attributes>',
        `        <divisions>${DIVISIONS}</divisions>`,
        `        <key><fifths>${model.fifths}</fifths></key>`,
        `        <time><beats>${model.beats}</beats><beat-type>${model.beatType}</beat-type></time>`,
        clefs,
        '      </attributes>',
        '      <direction placement="above">',
        `        <direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${model.tempo}</per-minute></metronome></direction-type>`,
        `        <sound tempo="${model.tempo}"/>`,
        '      </direction>',
      );
    }
    const preferFlats = model.fifths === 0 && flatsAround([...right, ...left], m, measureBeats);
    staves.forEach((item, s) => {
      if (s > 0) parts.push(`      <backup><duration>${measureBeats * DIVISIONS}</duration></backup>`);
      for (const piece of perStaff[s][m]) parts.push(pieceXml(piece, model.fifths, item.staff, item.voice, preferFlats));
    });
    if (m === count - 1) parts.push('      <barline location="right"><bar-style>light-heavy</bar-style></barline>');
    parts.push('    </measure>');
    return parts.join('\n');
  });

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>${esc(model.title)}</work-title></work>
  <identification>
    <creator type="composer">${esc(model.composer)}</creator>
    <encoding><software>Data Piano</software></encoding>
  </identification>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name></score-part>
  </part-list>
  <part id="P1">
${measures.join('\n')}
  </part>
</score-partwise>
`;
}

/** Del MusicXML ya leído al modelo editable (se pierden ligaduras de expresión, matices y letra). */
export function modelFromParsed(parsed: ParsedScore, info: { title: string; composer: string; tempo: number; fifths: number }): ScoreModel {
  const group = (hand: 'right' | 'left') => {
    const events = new Map<number, ScoreEvent>();
    for (const note of parsed.notes.filter((item) => item.hand === hand)) {
      const current = events.get(note.startBeats);
      if (current) {
        current.midis.push(note.midi);
        current.duration = Math.max(current.duration, note.durationBeats);
      } else events.set(note.startBeats, { start: note.startBeats, duration: note.durationBeats, midis: [note.midi] });
    }
    return normalizeEvents([...events.values()]);
  };
  return {
    ...info,
    beats: parsed.timeSignature.beats,
    beatType: parsed.timeSignature.beatType,
    right: group('right'),
    left: group('left'),
  };
}
