import { useEffect, useRef, useState } from 'react';
import { Accidental, Beam, Dot, Formatter, Renderer, Stave, StaveNote, Voice, VoiceMode } from 'vexflow/bravura';
import type { Staff } from '../lessons/content';
import { parseNote } from '../music/notes';

const INK = '#ece6ff';
const HIGHLIGHT = '#42e8ff';
const HEIGHT = 150;
const DURATIONS: Record<string, string> = { w: 'w', h: 'h', q: 'q', '8': '8' };

/** "E4/w" → nota de VexFlow; "r/h" → silencio. Las alteraciones se dibujan solo si están escritas. */
function toStaveNote(text: string, clef: 'treble' | 'bass', highlight: boolean): StaveNote {
  const [name, figure = 'q'] = text.split('/');
  const dotted = figure.endsWith('.');
  const duration = DURATIONS[figure.replace('.', '')] ?? 'q';
  if (name === 'r') {
    const rest = new StaveNote({ keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: `${duration}r`, clef, dots: dotted ? 1 : 0 });
    if (dotted) Dot.buildAndAttach([rest], { all: true });
    return rest;
  }
  // Acordes con "+": "C4+E4+G4/w"
  const pitches = name.split('+').map((part) => {
    const match = /^([A-G])([#bn]?)(\d)$/.exec(part);
    if (!match) throw new Error(`Nota inválida: ${text}`);
    return { letter: match[1], accidental: match[2], octave: match[3], midi: parseNote(`${match[1]}${match[2] === 'n' ? '' : match[2]}${match[3]}`) ?? 0 };
  });
  // VexFlow ordena las teclas de grave a agudo; así el índice de cada alteración coincide
  pitches.sort((a, b) => a.midi - b.midi);
  const note = new StaveNote({
    keys: pitches.map(({ letter, accidental, octave }) => `${letter.toLowerCase()}${accidental === 'n' ? '' : accidental}/${octave}`),
    duration,
    clef,
    dots: dotted ? 1 : 0,
  });
  pitches.forEach(({ accidental }, i) => {
    if (accidental) note.addModifier(new Accidental(accidental), i);
  });
  if (dotted) Dot.buildAndAttach([note], { all: true });
  const color = highlight ? HIGHLIGHT : INK;
  note.setStyle({ fillStyle: color, strokeStyle: color });
  note.setLedgerLineStyle({ strokeStyle: 'rgb(236 230 255 / 0.7)' });
  return note;
}

/**
 * Pentagrama fijo de las lecciones (pasos Pruébalo, Quiz y Lectura).
 * `clave: 'ninguna'` dibuja el pentagrama sin clave con las posiciones de la clave de Sol.
 */
export function StaticStaff({ staff, highlightIndex, className = '' }: { staff: Staff; highlightIndex?: number; className?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    document.fonts.load('30px Bravura').then(
      () => setFontReady(true),
      () => setFontReady(true),
    );
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = container.current;
    if (!element || width < 120 || !fontReady) return;
    element.innerHTML = '';
    const renderer = new Renderer(element, Renderer.Backends.SVG);
    // Ancho según el número de notas, sin pasar del contenedor
    const drawWidth = Math.min(width, 140 + staff.notas.length * 70);
    renderer.resize(drawWidth, HEIGHT);
    const ctx = renderer.getContext();
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);

    const clef = staff.clave === 'fa' ? 'bass' : 'treble';
    const stave = new Stave(8, 25, drawWidth - 16);
    if (staff.clave !== 'ninguna') stave.addClef(clef);
    stave.setStyle({ strokeStyle: 'rgb(236 230 255 / 0.55)', fillStyle: INK });
    stave.setContext(ctx).draw();
    if (staff.notas.length === 0) return;

    const notes = staff.notas.map((text, i) => toStaveNote(text, clef, i === highlightIndex));
    const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT).addTickables(notes);
    // Las corcheas seguidas se unen con una barra por tiempo, como en cualquier partitura; antes de dibujar, para que no salgan con corchete
    const beams = Beam.generateBeams(notes);
    new Formatter().joinVoices([voice]).format([voice], drawWidth - (stave.getNoteStartX() - 8) - 40);
    voice.draw(ctx, stave);
    for (const beam of beams) {
      beam.setStyle({ fillStyle: INK, strokeStyle: INK });
      beam.setContext(ctx).draw();
    }
  }, [staff, highlightIndex, width, fontReady]);

  return <div ref={container} className={`flex w-full justify-center ${className}`} style={{ height: HEIGHT }} aria-hidden="true" />;
}
