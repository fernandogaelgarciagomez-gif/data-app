import { memo, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { noteName, type Naming } from '../../music/notes';
import { blockHeight, blockState, cascadeBlocks, cascadePixelsPerBeat, easeBeat, isOwnHand, labelLayout, VERDICT_MARK, type CascadeBlock } from '../../practice/cascade';
import type { Verdict } from '../../practice/grader';
import type { Hands } from '../../practice/session';
import type { ParsedScore } from '../../score/timeline';
import { prefersReducedMotion, useSettingsStore } from '../../state/settingsStore';
import { KnownTag } from '../../score/KnownTag';
import type { KeyRange } from '../../ui/keyboardRange';
import { layoutKeys } from '../../ui/VirtualKeyboard';

const HAND_COLOR = { right: 'bg-primario', left: 'bg-secundario' } as const;
const VERDICT_COLOR: Record<Verdict, string> = { 'on-time': 'bg-ok', late: 'bg-tarde', wrong: 'bg-error', missed: 'bg-omitida' };

/** Posición sin transformaciones: el teclado entra con una animación y getBoundingClientRect lo mediría a medio camino. */
function layoutLeft(element: HTMLElement): number {
  let left = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) left += node.offsetLeft + node.clientLeft;
  return left;
}

type BlockProps = { block: CascadeBlock; pixelsPerBeat: number; columnsWidth: number; beat: number; own: boolean; naming: Naming; verdict?: Verdict };

const Block = memo(function Block({ block, pixelsPerBeat, columnsWidth, beat, own, naming, verdict }: BlockProps) {
  const state = blockState(block, beat);
  const height = blockHeight(block.durationBeats, pixelsPerBeat);
  const name = noteName(block.midi, naming, false);
  const label = verdict ? `${name} ${VERDICT_MARK[verdict]}` : name;
  const layout = labelLayout(label, (columnsWidth * block.width) / 100, height);
  const color = verdict ? VERDICT_COLOR[verdict] : HAND_COLOR[block.hand];
  const look = !own
    ? 'opacity-25'
    : state === 'current' && !verdict
      ? 'z-20 ring-2 ring-acento shadow-[0_0_16px_var(--color-acento)]'
      : state === 'played' && !verdict
        ? 'opacity-30'
        : '';
  return (
    <div
      data-midi={block.midi}
      data-state={state}
      data-hand={block.hand}
      data-own={own}
      data-verdict={verdict}
      className={`absolute flex items-end justify-center overflow-hidden rounded-[3px] pb-0.5 font-datos font-bold leading-none text-fondo ${color} ${look} ${block.black ? 'z-10 brightness-75' : ''}`}
      style={{
        left: `${block.left}%`,
        width: `${block.width}%`,
        bottom: block.startBeats * pixelsPerBeat,
        height,
        fontSize: layout?.size,
      }}
    >
      {layout && (
        <span className="flex flex-col items-center leading-[1.05]">
          {layout.lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      )}
    </div>
  );
});

type CascadeProps = {
  score: ParsedScore;
  /** Posición del cursor de la partitura: en modo espera, la cascada se detiene aquí. */
  cursorBeat: number;
  /** En modo tiempo, dónde va la música ahora mismo; null si no está corriendo. */
  beatNow: () => number | null;
  /** El teclado virtual con el que se alinea cada columna. */
  keyboard: RefObject<HTMLElement | null>;
  /** Las teclas que dibuja ese teclado. */
  range: KeyRange;
  hands: Hands;
  verdicts?: ReadonlyMap<string, Verdict>;
  /** La entrada, en negras de la partitura: se ve más tenue. */
  lead?: { startBeats: number; beats: number };
};

/** Las notas caen sobre el teclado (docs/modulos/03-practica.md): se mueve una sola capa, sin redibujar cada nota. */
export function Cascade({ score, cursorBeat, beatNow, keyboard, range, hands, verdicts, lead }: CascadeProps) {
  const naming = useSettingsStore((state) => state.naming);
  const { low, high } = range;
  const keys = useMemo(() => layoutKeys(low, high), [low, high]);
  const { blocks, outOfRange } = useMemo(() => cascadeBlocks(score.notes, keys), [score.notes, keys]);
  const octaves = useMemo(() => keys.filter((key) => key.midi % 12 === 0), [keys]);
  const bothHands = useMemo(() => new Set(blocks.map((block) => block.hand)).size > 1, [blocks]);

  const host = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ left: 0, width: 0, height: 0 });

  // Cada columna cae justo sobre su tecla, aunque la tarjeta y el teclado no midan exactamente lo mismo
  useEffect(() => {
    const element = host.current;
    // El contenedor de las teclas: el marco del teclado es un poco más ancho que ellas
    const target = keyboard.current?.querySelector<HTMLElement>('[data-midi]')?.parentElement;
    if (!element || !target) return;
    const measure = () => setFrame({ left: layoutLeft(target) - layoutLeft(element), width: target.offsetWidth, height: element.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(target);
    return () => observer.disconnect();
  }, [keyboard]);

  const beatsPerMeasure = score.measures[0]?.beats ?? 4;
  const shortest = useMemo(() => Math.min(...blocks.map((block) => block.durationBeats).filter((beats) => beats > 0)), [blocks]);
  const zoom = useSettingsStore((state) => state.practiceZoom);
  const pixelsPerBeat = cascadePixelsPerBeat(frame.height, beatsPerMeasure, Number.isFinite(shortest) ? shortest : 1, zoom);
  const cursor = useRef(cursorBeat);
  cursor.current = cursorBeat;

  useEffect(() => {
    if (!track.current || pixelsPerBeat <= 0) return;
    let shown = cursor.current;
    let previous = performance.now();
    let animation = 0;
    const tick = (now: number) => {
      const running = beatNow();
      if (running !== null) shown = running;
      else shown = prefersReducedMotion() ? cursor.current : easeBeat(shown, cursor.current, now - previous);
      previous = now;
      if (track.current) track.current.style.transform = `translateY(${shown * pixelsPerBeat}px)`;
      animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [beatNow, pixelsPerBeat]);

  return (
    <div ref={host} role="img" aria-label="Cascada de notas" data-cascada className="absolute inset-0 isolate overflow-hidden bg-fondo/40">
      <div className="absolute inset-y-0" style={{ left: frame.left, width: frame.width }}>
        {octaves.map((key) => (
          <div key={key.midi} className="absolute inset-y-0 w-px bg-linea/70" style={{ left: `${key.left}%` }} />
        ))}
        <div ref={track} className="absolute inset-x-0 bottom-0 h-0 will-change-transform">
          {score.measures.map((measure) => (
            <div key={`${measure.number}-${measure.startBeats}`} className="absolute inset-x-0 h-px bg-linea" style={{ bottom: measure.startBeats * pixelsPerBeat }}>
              <span className="absolute bottom-0.5 left-1 font-datos text-sm text-texto-2/70">{measure.number}</span>
            </div>
          ))}
          {pixelsPerBeat > 0 &&
            blocks.map((block) => (
              <Block
                key={block.id}
                block={block}
                pixelsPerBeat={pixelsPerBeat}
                columnsWidth={frame.width}
                beat={cursorBeat}
                own={isOwnHand(block.hand, hands)}
                naming={naming}
                verdict={verdicts?.get(block.id)}
              />
            ))}
          {lead && pixelsPerBeat > 0 && (
            <div className="absolute inset-x-0 z-20 border-t-2 border-dashed border-acento/60 bg-fondo/50" style={{ bottom: lead.startBeats * pixelsPerBeat, height: lead.beats * pixelsPerBeat }}>
              <KnownTag className="right-1 top-1" />
            </div>
          )}
        </div>
      </div>
      {/* La línea donde cada nota llega a su tecla */}
      <div className="absolute inset-x-0 bottom-0 z-30 h-[3px] bg-acento shadow-[0_0_12px_var(--color-acento)]" />
      {(bothHands || outOfRange > 0) && (
        <p className="absolute right-3 top-2 z-30 flex gap-3 rounded bg-fondo/80 px-2 py-1 font-datos text-sm text-texto-2">
          {bothHands && (
            <>
              <span>
                <span className="mr-1 inline-block size-2.5 rounded-sm bg-primario" />
                Derecha
              </span>
              <span>
                <span className="mr-1 inline-block size-2.5 rounded-sm bg-secundario" />
                Izquierda
              </span>
            </>
          )}
          {outOfRange > 0 && <span className="text-tarde">{outOfRange} fuera de tu teclado</span>}
        </p>
      )}
    </div>
  );
}
