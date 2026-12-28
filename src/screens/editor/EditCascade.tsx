import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { addNote, handFor, measureCount, measureLength, moveTo, setDuration, setPitch, type Edited, type Hand, type Selection } from '../../import/edit';
import { GRID, quantize, type ScoreModel } from '../../import/model';
import { noteName } from '../../music/notes';
import { blockHeight, cascadePixelsPerBeat, labelLayout } from '../../practice/cascade';
import { useSettingsStore } from '../../state/settingsStore';
import type { KeyRange } from '../../ui/keyboardRange';
import { useKeyboardFrame } from '../../ui/useKeyboardFrame';
import { layoutKeys } from '../../ui/VirtualKeyboard';

const HAND_COLOR = { right: 'bg-primario', left: 'bg-secundario' } as const;
const HAND_TEXT = { right: 'mano derecha', left: 'mano izquierda' } as const;
/** Antes de estos píxeles es un toque, no un arrastre. */
const DRAG_PX = 6;
/** La orilla de arriba de un bloque, de donde se estira. */
const EDGE_PX = 9;
/** Un toque así de cerca (en negras) de otra nota empieza junto con ella. */
const JOIN_BEATS = 0.2;

type Drag = { x: number; y: number; selection: Selection; kind: 'cuerpo' | 'orilla'; axis: 'nota' | 'tiempo' | null };

type EditCascadeProps = {
  model: ScoreModel;
  selection: Selection | null;
  /** Notas por revisar, como «mano:inicio:nota». */
  doubtful: ReadonlySet<string>;
  /** La nota más corta al abrir: fija la escala, para que no cambie mientras se corrige. */
  shortest: number;
  keyboard: RefObject<HTMLElement | null>;
  range: KeyRange;
  /** Qué tiempo queda abajo, sobre el teclado. Se escribe al desplazarse. */
  position: RefObject<number>;
  /** Para llevar la vista a un tiempo desde afuera. */
  goTo: RefObject<((beat: number) => void) | null>;
  onSelect: (selection: Selection) => void;
  onEdit: (edited: Edited) => void;
  /** Cambió la nota mientras se arrastra: para oírla. */
  onHear: (midi: number) => void;
};

export const noteKey = (hand: Hand, start: number, midi: number) => `${hand}:${Math.round(start * 1000)}:${midi}`;

/** Corregir sobre las notas que caen (docs/modulos/06-importar.md): arrastrar, estirar y agregar en la columna de cada tecla. */
export function EditCascade({ model, selection, doubtful, shortest, keyboard, range, position, goTo, onSelect, onEdit, onHear }: EditCascadeProps) {
  const naming = useSettingsStore((state) => state.naming);
  const zoom = useSettingsStore((state) => state.practiceZoom);
  const { host, frame } = useKeyboardFrame(keyboard);
  const keys = useMemo(() => layoutKeys(range.low, range.high), [range]);
  const byMidi = useMemo(() => new Map(keys.map((key) => [key.midi, key])), [keys]);
  const drag = useRef<Drag | null>(null);
  const pressed = useRef(false);
  const [draft, setDraft] = useState<Edited | null>(null);
  const shown = draft?.model ?? model;
  const chosen = draft?.selection ?? selection;

  const length = measureLength(model);
  const ppb = cascadePixelsPerBeat(frame.height, length, shortest, zoom);
  // Un compás libre al final, para poder agregar notas
  const total = (measureCount(model) + 1) * length;
  const height = Math.max(frame.height, total * ppb);
  const [page, setPage] = useState(0);
  const beatsInView = ppb > 0 ? frame.height / ppb : 0;

  const scrollTo = (beat: number) => {
    if (host.current) host.current.scrollTop = height - beat * ppb - frame.height;
  };
  // Al crecer la canción o cambiar el tamaño, abajo se queda el mismo tiempo
  useLayoutEffect(() => {
    if (ppb > 0) scrollTo(position.current);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- solo cuando cambian las medidas
  }, [height, ppb, frame.height]);
  useEffect(() => {
    goTo.current = scrollTo;
    return () => {
      goTo.current = null;
    };
  });
  const onScroll = () => {
    if (!host.current || ppb <= 0) return;
    position.current = Math.max(0, (height - host.current.scrollTop - frame.height) / ppb);
    setPage(Math.floor(position.current / length));
  };

  // Solo se dibuja lo que está cerca: una canción larga tiene miles de notas
  const from = (page - 1) * length;
  const to = (page + 2) * length + beatsInView;
  const notes = (['left', 'right'] as Hand[]).flatMap((hand) =>
    shown[hand].flatMap((event, index) => (event.start + event.duration < from || event.start > to ? [] : event.midis.map((midi) => ({ hand, index, midi, event })))),
  );
  const outside = useMemo(() => [...model.right, ...model.left].flatMap((event) => event.midis).filter((midi) => !byMidi.has(midi)).length, [model, byMidi]);

  const center = (midi: number) => {
    const key = byMidi.get(midi)!;
    return ((key.left + key.width / 2) * frame.width) / 100;
  };
  const nearestKey = (x: number) => keys.reduce((best, key) => (Math.abs(center(key.midi) - x) < Math.abs(center(best.midi) - x) ? key : best), keys[0]).midi;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const block = (event.target as HTMLElement).closest<HTMLElement>('[data-nota]');
    pressed.current = block !== null;
    if (!block || event.button !== 0) return;
    const { hand, index, midi } = block.dataset;
    const picked = { hand: hand as Hand, index: Number(index), midi: Number(midi) };
    const box = block.getBoundingClientRect();
    const edge = (event.target as HTMLElement).closest('[data-orilla]') !== null || (box.height > 3 * EDGE_PX && event.clientY - box.top < EDGE_PX);
    drag.current = { x: event.clientX, y: event.clientY, selection: picked, kind: edge ? 'orilla' : 'cuerpo', axis: null };
    // El contenedor recibe el arrastre: el bloque se vuelve a dibujar al cambiar de nota
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(picked);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || ppb <= 0) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (current.axis === null) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_PX) return;
      // Un arrastre cambia una sola cosa: así mover la nota de lado no la saca de su tiempo
      current.axis = current.kind === 'cuerpo' && Math.abs(dx) > Math.abs(dy) ? 'nota' : 'tiempo';
    }
    const { selection: picked } = current;
    const original = model[picked.hand][picked.index];
    if (!original || picked.midi === undefined) return;
    const beats = quantize(-dy / ppb);
    let next: Edited;
    if (current.axis === 'nota') next = setPitch(model, picked, nearestKey(center(picked.midi) + dx));
    else if (current.kind === 'orilla') next = { model: setDuration(model, picked, original.duration + beats), selection: picked };
    else next = moveTo(model, picked, original.start + beats);
    const before = draft?.selection.midi ?? picked.midi;
    if (next.selection.midi !== undefined && next.selection.midi !== before) onHear(next.selection.midi);
    setDraft(next);
  };

  const finish = (commit: boolean) => {
    if (commit && drag.current && draft && draft.model !== model) onEdit(draft);
    drag.current = null;
    setDraft(null);
  };

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (pressed.current || ppb <= 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const beat = (box.bottom - event.clientY) / ppb;
    const percent = (x / frame.width) * 100;
    // Las teclas negras van encima de las blancas, como en el teclado
    const key = keys.find((item) => item.black && percent >= item.left && percent <= item.left + item.width) ?? keys.find((item) => !item.black && percent >= item.left && percent <= item.left + item.width);
    if (!key || beat < 0 || beat >= total) return;
    const starts = [...model.right, ...model.left].map((item) => item.start);
    const start = starts.find((item) => Math.abs(item - beat) < JOIN_BEATS) ?? Math.floor(beat / (2 * GRID)) * 2 * GRID;
    onEdit(addNote(model, handFor(model, start, key.midi), start, key.midi));
    onHear(key.midi);
  };

  return (
    <div ref={host} onScroll={onScroll} data-editor-cascada className="absolute inset-0 overflow-y-auto overflow-x-hidden bg-fondo/40 [scrollbar-width:none]">
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- con teclado se agrega desde los botones de arriba */}
      <div
        data-pista
        className="absolute top-0 cursor-copy select-none"
        style={{ left: frame.left, width: frame.width, height }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        onClick={onClick}
      >
        {keys
          .filter((key) => key.midi % 12 === 0)
          .map((key) => (
            <div key={key.midi} className="pointer-events-none absolute inset-y-0 w-px bg-linea/70" style={{ left: `${key.left}%` }} />
          ))}
        {Array.from({ length: measureCount(model) + 1 }, (_, i) => (
          <div key={i} className="pointer-events-none absolute inset-x-0 h-px bg-linea" style={{ bottom: i * length * ppb }}>
            <span className="absolute bottom-0.5 left-1 font-datos text-sm text-texto-2/70">{i + 1}</span>
          </div>
        ))}
        {ppb > 0 &&
          notes.map(({ hand, index, midi, event }) => {
            const key = byMidi.get(midi);
            if (!key) return null;
            const active = chosen?.hand === hand && chosen.index === index && (chosen.midi === undefined || chosen.midi === midi);
            const doubt = doubtful.has(noteKey(hand, event.start, midi));
            const tall = blockHeight(event.duration, ppb);
            const name = noteName(midi, naming, false);
            const label = labelLayout(doubt ? `${name} ?` : name, (frame.width * key.width) / 100, tall);
            return (
              <button
                key={`${hand}-${index}-${midi}`}
                type="button"
                data-nota
                data-hand={hand}
                data-index={index}
                data-midi={midi}
                data-dudosa={doubt || undefined}
                data-sonido="no"
                aria-pressed={active}
                aria-label={`${noteName(midi, naming)}, ${HAND_TEXT[hand]}, compás ${Math.floor(event.start / length + 1e-6) + 1}${doubt ? ', por revisar' : ''}`}
                onKeyDown={(press) => {
                  if (press.key !== 'Enter' && press.key !== ' ') return;
                  press.preventDefault();
                  onSelect({ hand, index, midi });
                }}
                className={`absolute flex cursor-grab touch-none items-end justify-center rounded-[3px] pb-0.5 font-datos font-bold leading-none text-fondo ${HAND_COLOR[hand]} ${key.black ? 'z-10 brightness-75' : ''} ${
                  active ? 'z-20 ring-2 ring-acento shadow-[0_0_16px_var(--color-acento)] brightness-100!' : doubt ? 'outline-2 outline-offset-1 outline-dashed outline-tarde' : ''
                }`}
                style={{ left: `${key.left}%`, width: `${key.width}%`, bottom: event.start * ppb, height: tall, fontSize: label?.size }}
              >
                {label && (
                  <span className="pointer-events-none flex flex-col items-center leading-[1.05]">
                    {label.lines.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </span>
                )}
                {/* La orilla se agarra por encima del bloque: en una nota corta no cabría adentro */}
                <span data-orilla={active || undefined} className={`absolute inset-x-[-4px] bottom-full flex h-5 cursor-ns-resize items-end justify-center ${active ? '' : 'hidden'}`}>
                  <span className="mb-0.5 h-1.5 w-full max-w-8 rounded-full bg-acento" />
                </span>
              </button>
            );
          })}
      </div>
      {outside > 0 && <p className="sticky right-3 top-2 z-30 ml-auto mr-3 w-fit rounded bg-fondo/80 px-2 py-1 font-datos text-sm text-tarde">{outside} fuera de tu teclado</p>}
    </div>
  );
}
