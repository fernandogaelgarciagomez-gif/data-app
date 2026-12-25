import { useEffect, useRef, useState } from 'react';
import { Accidental, Dot, Formatter, GhostNote, Renderer, Stave, StaveConnector, StaveNote, Voice, VoiceMode } from 'vexflow/bravura';
import { figureFor, isSharp, splitByClef, vexKey, type Chord } from './liveNotes';

const INK = '#ece6ff';
const LAST = '#ff4fd8';
const HEIGHT = 250;
/** Más chico que esto las notas ya no se distinguen. */
const MIN_SCALE = 0.35;

function notesFor(chords: Chord[], clef: 'treble' | 'bass', lastId: number | undefined, rhythm: number[] | undefined) {
  return chords.map((chord, index) => {
    const midis = splitByClef(chord.midis)[clef];
    // Sin metrónomo no hay ritmo: se dibujan solo cabezas de nota (redondas, sin plica).
    const figure = rhythm ? figureFor(rhythm[index] ?? 1) : null;
    const duration = figure?.duration ?? 'w';
    const dots = figure?.dots ?? 0;
    if (midis.length === 0) return new GhostNote({ duration, dots });
    const note = new StaveNote({ keys: midis.map(vexKey), duration, dots, clef, autoStem: true });
    if (dots > 0) Dot.buildAndAttach([note], { all: true });
    midis.forEach((midi, i) => {
      if (isSharp(midi)) note.addModifier(new Accidental('#'), i);
    });
    const color = chord.id === lastId ? LAST : INK;
    note.setStyle({ fillStyle: color, strokeStyle: color });
    note.setLedgerLineStyle({ strokeStyle: chord.id === lastId ? LAST : 'rgb(236 230 255 / 0.7)' });
    return note;
  });
}

/**
 * Gran pentagrama (Sol arriba, Fa abajo) que muestra las últimas notas tocadas.
 * `rhythm`: duración de cada acorde en negras (modo libre con metrónomo); sin él, solo cabezas de nota.
 * `fit`: se encoge para caber en el alto que le deje su contenedor (en un celular).
 */
export function LiveStaff({ chords, rhythm, fit = false }: { chords: Chord[]; rhythm?: number[]; fit?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, scale: 1 });
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    // La fuente musical viene dentro de VexFlow; se espera a que el navegador la tenga lista.
    document.fonts.load('30px Bravura').then(
      () => setFontReady(true),
      () => setFontReady(true),
    );
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const scale = fit ? Math.min(1, Math.max(MIN_SCALE, entry.contentRect.height / HEIGHT)) : 1;
      setSize({ width: Math.floor(entry.contentRect.width / scale), scale });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [fit]);

  const { width, scale } = size;
  useEffect(() => {
    const element = container.current;
    if (!element || width < 200 || !fontReady) return;
    element.innerHTML = '';

    const renderer = new Renderer(element, Renderer.Backends.SVG);
    renderer.resize(width * scale, HEIGHT * scale);
    const ctx = renderer.getContext();
    ctx.scale(scale, scale);
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);

    const x = 24;
    const staveWidth = width - x - 12;
    const treble = new Stave(x, 20, staveWidth).addClef('treble');
    const bass = new Stave(x, 130, staveWidth).addClef('bass');
    for (const stave of [treble, bass]) stave.setStyle({ strokeStyle: 'rgb(236 230 255 / 0.55)', fillStyle: INK });
    treble.setContext(ctx).draw();
    bass.setContext(ctx).draw();
    new StaveConnector(treble, bass).setType('brace').setContext(ctx).draw();
    new StaveConnector(treble, bass).setType('singleLeft').setContext(ctx).draw();

    if (chords.length === 0) return;
    const lastId = chords[chords.length - 1].id;
    const trebleVoice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT).addTickables(notesFor(chords, 'treble', lastId, rhythm));
    const bassVoice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT).addTickables(notesFor(chords, 'bass', lastId, rhythm));
    const available = staveWidth - (treble.getNoteStartX() - x) - 24;
    new Formatter().joinVoices([trebleVoice]).joinVoices([bassVoice]).format([trebleVoice, bassVoice], available);
    trebleVoice.draw(ctx, treble);
    bassVoice.draw(ctx, bass);
  }, [chords, rhythm, width, scale, fontReady]);

  return <div ref={container} className={`w-full ${fit ? 'h-full overflow-hidden' : ''}`} style={fit ? undefined : { height: HEIGHT }} aria-hidden="true" />;
}
