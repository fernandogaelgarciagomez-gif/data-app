import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay';
import { osmdPitchToMidi } from './osmdNotes';

const INK = '#ece6ff';

export type CursorState = {
  /** Notas MIDI que tocan en la posición del cursor (sin silencios). */
  expected: number[];
  atStart: boolean;
  atEnd: boolean;
};

export type ScoreViewerHandle = {
  next: () => void;
  previous: () => void;
  reset: () => void;
};

type ScoreViewerProps = {
  url: string;
  onCursorChange: (state: CursorState) => void;
};

/** Partitura completa con cursor, dibujada con OpenSheetMusicDisplay. */
export const ScoreViewer = forwardRef<ScoreViewerHandle, ScoreViewerProps>(function ScoreViewer({ url, onCursorChange }, ref) {
  const container = useRef<HTMLDivElement>(null);
  const osmd = useRef<OpenSheetMusicDisplay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // Pasos desde el inicio, para saber si el cursor está al principio
  const position = useRef(0);
  const onChange = useRef(onCursorChange);
  onChange.current = onCursorChange;

  const report = () => {
    const cursor = osmd.current?.cursor;
    if (!cursor) return;
    const expected = cursor
      .NotesUnderCursor()
      .filter((note) => !note.isRest() && note.Pitch)
      .map((note) => osmdPitchToMidi(note.Pitch.Octave, note.Pitch.FundamentalNote, note.Pitch.AccidentalHalfTones));
    onChange.current({
      expected: [...new Set(expected)].sort((a, b) => a - b),
      atStart: position.current === 0,
      atEnd: cursor.Iterator.EndReached,
    });
    // Mantiene el cursor a la vista dentro del contenedor con scroll
    cursor.cursorElement?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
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
      osmd.current?.cursor.reset();
      position.current = 0;
      report();
    },
  }));

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const display = new OpenSheetMusicDisplay(element, {
      autoResize: true,
      backend: 'svg',
      // El título y el autor ya están en la cabecera de la pantalla
      drawTitle: false,
      drawComposer: false,
      drawCredits: false,
      drawPartNames: false,
      defaultFontFamily: 'Space Grotesk',
      defaultColorMusic: INK,
      defaultColorLabel: INK,
      defaultColorTitle: INK,
      // follow de OSMD solo desplaza la ventana; el cursor se sigue a mano en report()
      cursorsOptions: [{ type: 0, color: '#b46cff', alpha: 0.35, follow: false }],
    });
    osmd.current = display;

    display
      .load(url)
      .then(() => {
        if (cancelled) return;
        display.render();
        display.cursor.show();
        position.current = 0;
        setLoading(false);
        report();
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setLoading(false);
        setError(reason instanceof Error ? reason.message : 'No se pudo abrir la partitura.');
      });

    return () => {
      cancelled = true;
      display.clear();
      osmd.current = null;
    };
  }, [url]); // report solo lee refs

  return (
    <div className="relative">
      {loading && <p className="py-10 text-center font-datos text-sm text-texto-2">Cargando partitura…</p>}
      {error && <p className="py-10 text-center text-sm text-error">{error}</p>}
      <div ref={container} className="w-full" />
    </div>
  );
});
