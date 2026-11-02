import { useEffect, useRef, useState } from 'react';
import {
  Accidental,
  Articulation,
  BarlineType,
  Beam,
  Curve,
  Dot,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  StaveTie,
  Voice,
  VoiceMode,
  type RenderContext,
  type SVGContext,
} from 'vexflow/bravura';
import { parseNote } from '../../music/notes';
import { FONT, INK, MUTED, STAFF_LINE, TONES, type Tone } from './tones';

type Clef = 'treble' | 'bass';
// Posiciones de los modificadores de VexFlow (Modifier.Position)
const ABOVE = 3;
const BELOW = 4;
const BARS = { single: BarlineType.SINGLE, double: BarlineType.DOUBLE, end: BarlineType.END, repeat: BarlineType.REPEAT_END, none: BarlineType.NONE };

export type RowOptions = {
  x?: number;
  y?: number;
  width: number;
  /** null = pentagrama sin clave (posiciones de la clave de Sol). */
  clef?: Clef | null;
  time?: string;
  key?: string;
  /** Barra al final del último compás. */
  end?: keyof typeof BARS;
  /** Barra de repetición al principio del primer compás. */
  repeatStart?: boolean;
  /** Un compás por lista de notas: "C4/q", "G4/h.", "r/q", "C4+E4/w"; ":acc" acento, ":stacc" staccato y ":acento" (u otro tono) la pinta. */
  measures: string[][];
};

export type Row = { staves: Stave[]; notes: StaveNote[][]; all: StaveNote[] };

type LabelOptions = { tone?: Tone | 'ink' | 'muted'; size?: number; align?: 'left' | 'center' | 'right'; weight?: number; dynamic?: boolean };

const color = (tone: LabelOptions['tone'] = 'ink') => (tone === 'ink' ? INK : tone === 'muted' ? MUTED : TONES[tone]);

/** Lo que cada imagen usa para dibujar: renglones de compases, letreros, líneas y flechas, sobre VexFlow. */
export class Painter {
  constructor(
    readonly ctx: RenderContext,
    readonly width: number,
  ) {}

  row({ x = 6, y = 0, width, clef = 'treble', time, key, end = 'single', repeatStart = false, measures }: RowOptions): Row {
    // El primer compás lleva la clave, la armadura y el compás: le toca más ancho
    const extra = (clef ? 38 : 0) + (key ? 12 * keyAccidentals(key) + 6 : 0) + (time ? 26 : 0);
    const each = (width - extra) / measures.length;
    const staves: Stave[] = [];
    const notes: StaveNote[][] = [];
    let left = x;
    measures.forEach((specs, i) => {
      const stave = new Stave(left, y, each + (i === 0 ? extra : 0));
      if (i === 0) {
        if (clef) stave.addClef(clef);
        if (key) stave.addKeySignature(key);
        if (time) stave.addTimeSignature(time);
        if (repeatStart) stave.setBegBarType(BarlineType.REPEAT_BEGIN);
      }
      stave.setEndBarType(i === measures.length - 1 ? BARS[end] : BarlineType.SINGLE);
      stave.setStyle({ strokeStyle: STAFF_LINE, fillStyle: INK });
      // Las notas pintadas dejan su color en el contexto: la barra del siguiente compás no debe heredarlo
      this.ctx.setFillStyle(INK);
      this.ctx.setStrokeStyle(INK);
      stave.setContext(this.ctx).draw();
      left += stave.getWidth();
      staves.push(stave);

      const measure = specs.map((spec) => toNote(spec, clef ?? 'treble'));
      notes.push(measure);
      if (measure.length === 0) return;
      const beams = Beam.generateBeams(measure);
      const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT).addTickables(measure);
      const room = stave.getX() + stave.getWidth() - stave.getNoteStartX() - 16;
      new Formatter().joinVoices([voice]).format([voice], Math.max(20, room));
      voice.draw(this.ctx, stave);
      beams.forEach((beam) => beam.setStyle({ fillStyle: INK, strokeStyle: INK }).setContext(this.ctx).draw());
    });
    return { staves, notes, all: notes.flat() };
  }

  /** Centro de la cabeza de la nota. */
  x(note: StaveNote): number {
    return (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2;
  }

  /** Altura de una línea del pentagrama: 0 = la de arriba, 4 = la de abajo (la primera, como se cuenta en clase). */
  lineY(stave: Stave, line: number): number {
    return stave.getYForLine(line);
  }

  /** Letrero; nunca se sale de la imagen, aunque se pida junto a una orilla. */
  label(text: string, x: number, y: number, { tone, size = 13, align = 'center', weight = 600, dynamic = false }: LabelOptions = {}) {
    this.ctx.save();
    if (dynamic) this.ctx.setFont('Georgia, serif', size, 'bold', 'italic');
    else this.ctx.setFont(FONT, size, weight);
    this.ctx.setFillStyle(color(tone));
    const width = this.ctx.measureText(text).width;
    const wanted = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
    this.ctx.fillText(text, Math.max(4, Math.min(wanted, this.width - 4 - width)), y);
    this.ctx.restore();
  }

  line(x1: number, y1: number, x2: number, y2: number, { tone, width = 1.5, dash }: { tone?: LabelOptions['tone']; width?: number; dash?: number[] } = {}) {
    this.ctx.save();
    this.ctx.setStrokeStyle(color(tone));
    this.ctx.setLineWidth(width);
    if (dash) this.ctx.setLineDash(dash);
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  arrow(x1: number, y1: number, x2: number, y2: number, tone: LabelOptions['tone'] = 'acento') {
    this.line(x1, y1, x2, y2, { tone });
    const angle = Math.atan2(y2 - y1, x2 - x1);
    for (const side of [-1, 1]) {
      const a = angle + Math.PI + side * 0.45;
      this.line(x2, y2, x2 + 8 * Math.cos(a), y2 + 8 * Math.sin(a), { tone });
    }
  }

  /** Corchete horizontal con su letrero, arriba (`up`) o abajo de un tramo. */
  bracket(x1: number, x2: number, y: number, text: string, { tone = 'acento', up = true }: { tone?: Tone; up?: boolean } = {}) {
    const tick = up ? 5 : -5;
    this.line(x1, y + tick, x1, y, { tone });
    this.line(x1, y, x2, y, { tone });
    this.line(x2, y, x2, y + tick, { tone });
    this.label(text, (x1 + x2) / 2, up ? y - 6 : y + 16, { tone, size: 12 });
  }

  tie(first: StaveNote, last: StaveNote) {
    new StaveTie({ firstNote: first, lastNote: last, firstIndexes: [0], lastIndexes: [0] }).setStyle({ strokeStyle: TONES.acento, fillStyle: TONES.acento }).setContext(this.ctx).draw();
  }

  slur(first: StaveNote, last: StaveNote) {
    new Curve(first, last, { thickness: 2, cps: [{ x: 0, y: 14 }, { x: 0, y: 14 }] }).setStyle({ strokeStyle: TONES.acento, fillStyle: TONES.acento }).setContext(this.ctx).draw();
  }
}

/** Cuántas alteraciones lleva la armadura (para darle ancho al primer compás). */
function keyAccidentals(key: string): number {
  const counts: Record<string, number> = { C: 0, G: 1, D: 2, A: 3, E: 4, F: 1, Bb: 2, Eb: 3, Am: 0, Em: 1, Dm: 1 };
  return counts[key] ?? 2;
}

function toNote(spec: string, clef: Clef): StaveNote {
  const [body, ...flags] = spec.split(':');
  const [name, figure = 'q'] = body.split('/');
  const dotted = figure.endsWith('.');
  const duration = figure.replace('.', '');
  let note: StaveNote;
  if (name === 'r') {
    note = new StaveNote({ keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: `${duration}r`, clef, dots: dotted ? 1 : 0 });
  } else {
    const pitches = name.split('+').map((part) => {
      const match = /^([A-G])([#bn]?)(\d)$/.exec(part);
      if (!match) throw new Error(`Nota inválida: ${spec}`);
      return { letter: match[1], accidental: match[2], octave: match[3], midi: parseNote(`${match[1]}${match[2] === 'n' ? '' : match[2]}${match[3]}`) ?? 0 };
    });
    pitches.sort((a, b) => a.midi - b.midi);
    note = new StaveNote({
      keys: pitches.map(({ letter, accidental, octave }) => `${letter.toLowerCase()}${accidental === 'n' ? '' : accidental}/${octave}`),
      duration,
      clef,
      dots: dotted ? 1 : 0,
      // Plica hacia arriba debajo de la tercera línea y hacia abajo encima, como en una partitura impresa
      autoStem: true,
    });
    pitches.forEach(({ accidental }, i) => accidental && note.addModifier(new Accidental(accidental), i));
  }
  if (dotted) Dot.buildAndAttach([note], { all: true });
  // El staccato va del lado de la cabeza de la nota; el acento, encima ("sobre la nota", como dice la lección 4.3)
  const headSide = note.getStemDirection() === 1 ? BELOW : ABOVE;
  if (flags.includes('acc')) note.addModifier(new Articulation('a>').setPosition(ABOVE), 0);
  if (flags.includes('stacc')) note.addModifier(new Articulation('a.').setPosition(headSide), 0);
  const tone = flags.find((flag): flag is Tone => flag in TONES);
  const ink = tone ? TONES[tone] : INK;
  note.setStyle({ fillStyle: ink, strokeStyle: ink });
  note.setLedgerLineStyle({ strokeStyle: 'rgb(236 230 255 / 0.7)' });
  return note;
}

let fontsReady: Promise<unknown> | null = null;

/** Imagen de pentagrama de una lección: se dibuja con VexFlow y se escala al ancho disponible. */
export function StaffDiagram({ width, height, draw }: { width: number; height: number; draw: (painter: Painter) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fontsReady ??= Promise.allSettled([document.fonts.load('30px Bravura'), document.fonts.load(`600 13px Inter`)]);
    let cancelled = false;
    void fontsReady.then(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const element = container.current;
    if (!element || !ready) return;
    element.innerHTML = '';
    const renderer = new Renderer(element, Renderer.Backends.SVG);
    renderer.resize(width, height);
    const ctx = renderer.getContext();
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);
    draw(new Painter(ctx, width));
    const svg = (ctx as SVGContext).svg;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.style.width = '100%';
    svg.style.height = 'auto';
    svg.style.maxWidth = `${width * 1.15}px`;
  }, [ready, width, height, draw]);

  return <div ref={container} className="flex w-full justify-center" aria-hidden="true" style={{ minHeight: ready ? undefined : height * 0.6 }} />;
}
