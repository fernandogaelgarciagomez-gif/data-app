import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay';
import { continuesTie, osmdPitchToMidi } from './osmdNotes';
import { fetchContent } from '../fetchContent';
import { userMessage } from '../errors';
import { KnownTag } from './KnownTag';

// Tinta sobre la tarjeta oscura y sobre papel (Ajustes → Pantalla → Partitura)
const INK = '#ece6ff';
const PAPER_INK = '#1a1130';

/**
 * Centra el cursor solo dentro del contenedor con scroll más cercano. scrollIntoView también movía la página:
 * cuando la pantalla no alcanza (texto grande o laptop chica), escondía la cabecera de la partitura.
 */
function centerInScroller(element: HTMLElement) {
  let scroller = element.parentElement;
  while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
  if (!scroller) return;
  const box = scroller.getBoundingClientRect();
  const target = element.getBoundingClientRect();
  scroller.scrollTo({ top: scroller.scrollTop + target.top - box.top - (box.height - target.height) / 2, behavior: 'smooth' });
}

type Box = { left: number; top: number; width: number; height: number };

/** OSMD mide en espacios del pentagrama: cada uno son 10 píxeles al 100 %. */
const UNIT = 10;
/** Espacios libres arriba y abajo del compás, para la digitación y las líneas adicionales. */
const BOX_MARGIN = 3;

/** Dónde quedó dibujado un compás, con todos sus pentagramas, en píxeles. */
function measureBox(display: OpenSheetMusicDisplay, index: number): Box | null {
  const staves = (display.GraphicSheet?.MeasureList[index] ?? []).filter(Boolean).map((measure) => measure.PositionAndShape);
  if (staves.length === 0) return null;
  const scale = UNIT * display.Zoom;
  const top = Math.min(...staves.map((box) => box.AbsolutePosition.y)) - BOX_MARGIN;
  const bottom = Math.max(...staves.map((box) => box.AbsolutePosition.y)) + 4 + BOX_MARGIN;
  return { left: staves[0].AbsolutePosition.x * scale, top: top * scale, width: staves[0].Size.width * scale, height: (bottom - top) * scale };
}

export type CursorState = {
  /** Notas MIDI que hay que tocar en la posición del cursor (sin silencios ni las que siguen por una ligadura). */
  expected: number[];
  atStart: boolean;
  atEnd: boolean;
  /** Tiempo de la posición del cursor en la partitura, en negras. */
  beat: number;
};

export type ScoreViewerHandle = {
  next: () => void;
  previous: () => void;
  reset: () => void;
  /** Lleva el cursor a la última posición que empieza en `beats` o antes (para el modo tiempo y el loop). */
  seek: (beats: number) => void;
};

type ScoreViewerProps = {
  /** URL del MusicXML o el MusicXML mismo (empieza con <?xml). */
  source: string;
  onCursorChange: (state: CursorState) => void;
  /** Tinta oscura para dibujar sobre fondo claro. */
  paper?: boolean;
  /** Tamaño del dibujo (1 es el de OSMD); se cambia con Tamaño − / + sin volver a cargar la partitura. */
  zoom?: number;
  /** El compás de entrada, que se ve más tenue: su lugar en la partitura, contando desde 0. */
  known?: number;
};

/** Partitura completa con cursor, dibujada con OpenSheetMusicDisplay. */
export const ScoreViewer = forwardRef<ScoreViewerHandle, ScoreViewerProps>(function ScoreViewer({ source, onCursorChange, paper = false, zoom = 1, known }, ref) {
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const container = useRef<HTMLDivElement>(null);
  const osmd = useRef<OpenSheetMusicDisplay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [knownBox, setKnownBox] = useState<Box | null>(null);
  // Pasos desde el inicio, para saber si el cursor está al principio
  const position = useRef(0);
  // Tiempo (en negras) de cada posición del cursor
  const stamps = useRef<number[]>([]);
  const onChange = useRef(onCursorChange);
  onChange.current = onCursorChange;

  const report = () => {
    const cursor = osmd.current?.cursor;
    if (!cursor) return;
    const expected = cursor
      .NotesUnderCursor()
      .filter((note) => !note.isRest() && note.Pitch && !continuesTie(note))
      .map((note) => osmdPitchToMidi(note.Pitch.Octave, note.Pitch.FundamentalNote, note.Pitch.AccidentalHalfTones));
    onChange.current({
      expected: [...new Set(expected)].sort((a, b) => a - b),
      atStart: position.current === 0,
      atEnd: cursor.Iterator.EndReached,
      beat: stamps.current[position.current] ?? stamps.current[stamps.current.length - 1] ?? 0,
    });
    // Mantiene el cursor a la vista dentro del contenedor con scroll
    if (cursor.cursorElement) centerInScroller(cursor.cursorElement);
  };

  useImperativeHandle(ref, () => ({
    next: () => {
      const cursor = osmd.current?.cursor;
      if (!cursor || cursor.Iterator.EndReached) return;
      cursor.next();
      position.current++;
      report();
    },
    previous: () => {
      if (!osmd.current || position.current === 0) return;
      osmd.current.cursor.previous();
      position.current--;
      report();
    },
    reset: () => {
      // Hasta que la partitura carga no hay cursor
      osmd.current?.cursor?.reset();
      position.current = 0;
      report();
    },
    seek: (beats) => {
      const cursor = osmd.current?.cursor;
      if (!cursor) return;
      const target = Math.max(0, stamps.current.findLastIndex((stamp) => stamp <= beats + 1e-6));
      if (target === position.current) return;
      if (target < position.current) {
        cursor.reset();
        position.current = 0;
      }
      while (position.current < target && !cursor.Iterator.EndReached) {
        cursor.next();
        position.current++;
      }
      report();
    },
  }));

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const ink = paper ? PAPER_INK : INK;
    const display = new OpenSheetMusicDisplay(element, {
      autoResize: true,
      backend: 'svg',
      // El título y el autor ya están en la cabecera de la pantalla
      drawTitle: false,
      drawComposer: false,
      drawCredits: false,
      drawPartNames: false,
      // Las partituras del contenido no traen barras: OSMD une las corcheas por tiempo
      autoBeam: true,
      defaultFontFamily: 'Space Grotesk',
      defaultColorMusic: ink,
      defaultColorLabel: ink,
      defaultColorTitle: ink,
      // Con número en cada compás, el número se encimaba con la digitación de la primera nota
      drawMeasureNumbersOnlyAtSystemStart: true,
      // follow de OSMD solo desplaza la ventana; el cursor se sigue a mano en report()
      cursorsOptions: [{ type: 0, color: '#b46cff', alpha: 0.35, follow: false }],
    });
    osmd.current = display;

    // La dirección se pide aquí y no en OSMD, que abandona a los 5 segundos: con internet lento la partitura no abría
    const isAddress = /^(\/|https?:)/.test(source);
    const content = isAddress ? fetchContent(source).then((response) => {
      if (!response.ok) throw new Error(`La partitura respondió ${response.status}`);
      return response.text();
    }) : Promise.resolve(source);
    content
      .then((xml) => (cancelled ? undefined : display.load(xml)))
      .then(() => {
        if (cancelled) return;
        display.Zoom = zoomRef.current;
        display.render();
        display.cursor.show();
        // Recorre una copia del iterador igual que cursor.next(), sin mover el cursor visible
        // El cursor de OSMD sigue las repeticiones y su tiempo regresa al repetir; aquí se cuenta el tiempo como
        // suena: en cada salto hacia atrás se suma lo que faltaba para terminar el compás de donde se salta.
        const walker = display.cursor.Iterator.clone();
        const found: number[] = [];
        let offset = 0;
        let previous = -Infinity;
        let previousMeasureEnd = 0;
        while (!walker.EndReached) {
          const stamp = walker.currentTimeStamp.RealValue * 4;
          if (stamp < previous - 1e-9) offset += previousMeasureEnd - stamp;
          found.push(stamp + offset);
          previous = stamp;
          const measure = walker.CurrentMeasure;
          if (measure) previousMeasureEnd = (measure.AbsoluteTimestamp.RealValue + measure.Duration.RealValue) * 4;
          walker.moveToNextVisibleVoiceEntry(false);
        }
        stamps.current = found;
        position.current = 0;
        setLoading(false);
        report();
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setLoading(false);
        setError(userMessage(reason, 'No se pudo abrir la partitura.'));
      });

    return () => {
      cancelled = true;
      display.clear();
      osmd.current = null;
    };
  }, [source, paper]); // report solo lee refs

  // Al cambiar el tamaño se vuelve a dibujar la misma partitura y el cursor se queda donde iba
  useEffect(() => {
    const display = osmd.current;
    if (!display || loading || error || display.Zoom === zoom) return;
    display.Zoom = zoom;
    display.render();
    display.cursor.update();
    report();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- report solo lee refs
  }, [zoom, loading, error]);

  // La partitura se vuelve a dibujar al cambiar el tamaño o el ancho: la tapa del compás de entrada se mide otra vez
  useEffect(() => {
    const element = container.current;
    if (!element || known === undefined || loading || error) return setKnownBox(null);
    const place = () => setKnownBox(osmd.current && measureBox(osmd.current, known));
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    return () => observer.disconnect();
  }, [known, zoom, loading, error]);

  return (
    <div className="relative">
      {/* Encimado: si ocupara lugar, al quitarse subía la partitura y la nota actual quedaba cortada */}
      {loading && <p className="absolute inset-x-0 top-0 py-10 text-center font-datos text-sm text-texto-2">Cargando partitura…</p>}
      {error && <p className="py-10 text-center text-sm text-error">{error}</p>}
      <div ref={container} className="w-full" />
      {knownBox && (
        <div data-entrada className={`pointer-events-none absolute rounded border border-dashed border-acento/60 ${paper ? 'bg-white/55' : 'bg-superficie/55'}`} style={knownBox}>
          {/* Debajo del compás: adentro tapaba la digitación */}
          <KnownTag className="left-0 top-full" />
        </div>
      )}
    </div>
  );
});
