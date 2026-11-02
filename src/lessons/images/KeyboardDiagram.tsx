import { isBlackKey, noteName } from '../../music/notes';
import { useSettingsStore } from '../../state/settingsStore';
import { BLACK_KEY, FONT, INK, KEY_EDGE, MUTED, TONES, WHITE_KEY, type Tone } from './tones';

/** Tecla pintada: color, nombre propio (si no, el de la nota) y número de dedo. `dim` la pinta más tenue. */
export type KeyMark = { midi: number; tone?: Tone; label?: string; finger?: number; dim?: boolean };

/** Corchete sobre o bajo un tramo de teclas, con su nombre. `arrow` pone punta en `to`; `level` apila corchetes. */
export type KeySpan = { from: number; to: number; label: string; tone?: Tone; below?: boolean; level?: number; arrow?: boolean };

type KeyboardDiagramProps = {
  low: number;
  high: number;
  marks?: KeyMark[];
  spans?: KeySpan[];
  /** Nombres en las teclas blancas: todas, solo los Do o ninguna (las marcadas siempre llevan el suyo). */
  names?: 'all' | 'c' | 'none';
  /** Textos en los extremos, con una flecha entre ellos (por ejemplo, Grave y Agudo). */
  ends?: [string, string];
  maxWidth?: number;
};

const W = 22;
const H = 100;
const BW = 13;
const BH = 62;
const PAD = 6;
const ROW = 24;

/** Teclado de las imágenes de las lecciones. Los nombres siguen Ajustes (Do Re Mi o C D E). */
export function KeyboardDiagram({ low, high, marks = [], spans = [], names = 'none', ends, maxWidth }: KeyboardDiagramProps) {
  const naming = useSettingsStore((state) => state.naming);

  const keys: { midi: number; black: boolean; x: number; w: number }[] = [];
  let whites = 0;
  for (let midi = low; midi <= high; midi++) {
    if (isBlackKey(midi)) keys.push({ midi, black: true, x: PAD + whites * W - BW / 2, w: BW });
    else keys.push({ midi, black: false, x: PAD + whites++ * W, w: W });
  }
  const width = PAD * 2 + whites * W;
  // Un teclado de una octava no debe crecer tanto como uno de cinco
  const shown = maxWidth ?? Math.min(560, width * 1.7);
  // Con muchas teclas la imagen se achica: la letra crece para seguir leyéndose
  const fs = Math.max(9, width / 42);

  const byMidi = new Map(marks.map((mark) => [mark.midi, mark]));
  const above = spans.filter((span) => !span.below);
  const below = spans.filter((span) => span.below);
  const levels = (list: KeySpan[]) => (list.length ? Math.max(...list.map((span) => span.level ?? 0)) + 1 : 0);
  const blackLabels = marks.some((mark) => isBlackKey(mark.midi) && mark.label);
  const labelRow = blackLabels ? fs + 8 : 0;
  const top = 6 + levels(above) * ROW + labelRow;
  const bottom = top + H;
  const height = bottom + levels(below) * ROW + (ends ? fs + 14 : 0) + 6;

  const center = (midi: number) => {
    const key = keys.find((item) => item.midi === midi);
    return key ? key.x + key.w / 2 : midi < low ? PAD : width - PAD;
  };
  const fill = (mark: KeyMark | undefined, base: string) => (mark?.tone ? TONES[mark.tone] : mark ? TONES.acento : base);
  const keyName = (midi: number) => {
    const mark = byMidi.get(midi);
    if (mark?.label !== undefined) return mark.label;
    if (mark || names === 'all' || (names === 'c' && midi % 12 === 0)) return noteName(midi, naming, false);
    return null;
  };

  const spanPath = (span: KeySpan, y: number, tick: number) => {
    const x1 = center(span.from);
    const x2 = center(span.to);
    return `M${x1} ${y + tick} V${y} H${x2} V${y + tick}`;
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block h-auto w-full" style={{ maxWidth: shown }} aria-hidden="true">
      {keys
        .filter((key) => !key.black)
        .map((key) => {
          const mark = byMidi.get(key.midi);
          const name = keyName(key.midi);
          return (
            <g key={key.midi}>
              <rect x={key.x} y={top} width={W} height={H} rx={3} fill={fill(mark, WHITE_KEY)} fillOpacity={mark?.dim ? 0.45 : 1} stroke={KEY_EDGE} />
              {mark?.finger && (
                <g>
                  <circle cx={key.x + W / 2} cy={bottom - fs * 2.6} r={fs * 0.8} fill={BLACK_KEY} />
                  <text x={key.x + W / 2} y={bottom - fs * 2.25} fontSize={fs} fontWeight={700} fill={INK} textAnchor="middle" fontFamily={FONT}>
                    {mark.finger}
                  </text>
                </g>
              )}
              {name && (
                <text x={key.x + W / 2} y={bottom - 7} fontSize={fs * 0.9} fontWeight={600} fill={BLACK_KEY} textAnchor="middle" fontFamily={FONT}>
                  {name}
                </text>
              )}
            </g>
          );
        })}
      {keys
        .filter((key) => key.black)
        .map((key) => {
          const mark = byMidi.get(key.midi);
          return (
            <g key={key.midi}>
              <rect x={key.x} y={top} width={BW} height={BH} rx={2} fill={fill(mark, BLACK_KEY)} fillOpacity={mark?.dim ? 0.6 : 1} stroke={KEY_EDGE} />
              {mark?.finger && (
                <g>
                  <circle cx={key.x + BW / 2} cy={top + BH - fs} r={fs * 0.7} fill={INK} />
                  <text x={key.x + BW / 2} y={top + BH - fs * 0.65} fontSize={fs * 0.85} fontWeight={700} fill={BLACK_KEY} textAnchor="middle" fontFamily={FONT}>
                    {mark.finger}
                  </text>
                </g>
              )}
              {mark?.label && (
                <text x={key.x + BW / 2} y={top - 6} fontSize={fs * 0.9} fontWeight={600} fill={mark.tone ? TONES[mark.tone] : INK} textAnchor="middle" fontFamily={FONT}>
                  {mark.label}
                </text>
              )}
            </g>
          );
        })}
      {above.map((span, i) => {
        const y = top - labelRow - (span.level ?? 0) * ROW - 8;
        const color = TONES[span.tone ?? 'acento'];
        return (
          <g key={`a${i}`} stroke={color} fill="none" strokeWidth={1.5}>
            <path d={spanPath(span, y, 5)} />
            {span.arrow && <Arrowhead x={center(span.to)} y={y} left={span.to < span.from} color={color} />}
            <text x={(center(span.from) + center(span.to)) / 2} y={y - 5} fontSize={fs} fontWeight={600} fill={color} stroke="none" textAnchor="middle" fontFamily={FONT}>
              {span.label}
            </text>
          </g>
        );
      })}
      {below.map((span, i) => {
        const y = bottom + 8 + (span.level ?? 0) * ROW;
        const color = TONES[span.tone ?? 'acento'];
        return (
          <g key={`b${i}`} stroke={color} fill="none" strokeWidth={1.5}>
            <path d={spanPath(span, y, -5)} />
            {span.arrow && <Arrowhead x={center(span.to)} y={y} left={span.to < span.from} color={color} />}
            <text x={(center(span.from) + center(span.to)) / 2} y={y + fs + 3} fontSize={fs} fontWeight={600} fill={color} stroke="none" textAnchor="middle" fontFamily={FONT}>
              {span.label}
            </text>
          </g>
        );
      })}
      {ends && (
        <g fontFamily={FONT} fontSize={fs * 1.1} fontWeight={600}>
          <text x={PAD} y={height - 8} fill={TONES.primario}>
            ◀ {ends[0]}
          </text>
          <text x={width - PAD} y={height - 8} fill={TONES.acento} textAnchor="end">
            {ends[1]} ▶
          </text>
          <line x1={PAD + fs * 6} y1={height - 8 - fs * 0.35} x2={width - PAD - fs * 6} y2={height - 8 - fs * 0.35} stroke={MUTED} strokeDasharray="4 4" />
        </g>
      )}
    </svg>
  );
}

function Arrowhead({ x, y, left, color }: { x: number; y: number; left: boolean; color: string }) {
  const dx = left ? 6 : -6;
  return <path d={`M${x + dx} ${y - 4} L${x} ${y} L${x + dx} ${y + 4}`} stroke={color} fill="none" strokeWidth={1.5} />;
}
