import type { ReactNode } from 'react';
import { useSettingsStore } from '../../state/settingsStore';
import { BLACK_KEY, FONT, INK, MUTED, TONES } from './tones';
import type { LessonImageEntry } from './types';

// Imágenes que no son teclado ni pentagrama: las manos, las propiedades del sonido, el patrón de la escala y el cifrado.

/** Una mano vista desde arriba, con el número de cada dedo. `left` la refleja (el pulgar queda a la derecha). */
function Hand({ x, left, label }: { x: number; left: boolean; label: string }) {
  // Dedos de la mano derecha de izquierda a derecha: pulgar, índice, medio, anular, meñique. Cada uno gira desde su base.
  const fingers = [
    { n: 1, cx: 22, base: 136, h: 52, w: 26, tilt: -42 },
    { n: 2, cx: 48, base: 100, h: 76, w: 24, tilt: -6 },
    { n: 3, cx: 76, base: 96, h: 86, w: 24, tilt: 0 },
    { n: 4, cx: 104, base: 98, h: 78, w: 24, tilt: 5 },
    { n: 5, cx: 130, base: 106, h: 60, w: 22, tilt: 12 },
  ];
  // Los números no giran ni se reflejan: se calcula dónde queda la punta de cada dedo
  const tip = (finger: (typeof fingers)[number]) => {
    const angle = (finger.tilt * Math.PI) / 180;
    const reach = finger.h - 16;
    const px = finger.cx + reach * Math.sin(angle);
    const py = finger.base - reach * Math.cos(angle);
    return { x: x + (left ? 160 - px : px), y: py };
  };
  return (
    <g>
      <g transform={left ? `translate(${x + 160} 0) scale(-1 1)` : `translate(${x} 0)`} fill={TONES.primario} fillOpacity={0.35} stroke={TONES.primario} strokeWidth={2}>
        {fingers.map((finger) => (
          <rect
            key={finger.n}
            x={finger.cx - finger.w / 2}
            y={finger.base - finger.h}
            width={finger.w}
            height={finger.h + 10}
            rx={finger.w / 2}
            transform={`rotate(${finger.tilt} ${finger.cx} ${finger.base})`}
          />
        ))}
        <rect x={24} y={92} width={124} height={90} rx={34} />
      </g>
      {fingers.map((finger) => {
        const point = tip(finger);
        return (
          <g key={finger.n}>
            <circle cx={point.x} cy={point.y} r={10} fill={TONES.acento} />
            <text x={point.x} y={point.y + 5} fontSize={13} fontWeight={700} fill={BLACK_KEY} textAnchor="middle" fontFamily={FONT}>
              {finger.n}
            </text>
          </g>
        );
      })}
      <text x={x + 80} y={206} fontSize={14} fontWeight={600} fill={INK} textAnchor="middle" fontFamily={FONT}>
        {label}
      </text>
    </g>
  );
}

function Hands() {
  return (
    <svg viewBox="0 0 400 216" className="mx-auto block h-auto w-full max-w-md" aria-hidden="true">
      <Hand x={14} left label="Mano izquierda" />
      <Hand x={226} left={false} label="Mano derecha" />
    </svg>
  );
}

/** Las cuatro propiedades del sonido en cuatro tarjetas: altura, duración, intensidad y timbre. */
function SoundProperties() {
  const tile = (x: number, title: string, color: string, art: ReactNode) => (
    <g transform={`translate(${x} 0)`}>
      <rect x={2} y={2} width={116} height={116} rx={10} fill={color} fillOpacity={0.08} stroke={color} strokeOpacity={0.6} />
      {art}
      <text x={60} y={106} fontSize={13} fontWeight={600} fill={color} textAnchor="middle" fontFamily={FONT}>
        {title}
      </text>
    </g>
  );
  const sine = Array.from({ length: 41 }, (_, i) => `${i === 0 ? 'M' : 'L'}${18 + i * 2.1} ${40 - 14 * Math.sin((i / 40) * Math.PI * 4)}`).join(' ');
  const saw = 'M18 54 L39 26 L39 54 L60 26 L60 54 L81 26 L81 54 L102 26';
  return (
    <svg viewBox="0 0 490 120" className="mx-auto block h-auto w-full max-w-xl" aria-hidden="true">
      {tile(0, 'Altura', TONES.acento, [0, 1, 2, 3].map((i) => <circle key={i} cx={28 + i * 22} cy={78 - i * 14} r={7} fill={TONES.acento} />))}
      {tile(124, 'Duración', TONES.secundario, (
        <g fill={TONES.secundario}>
          <rect x={18} y={30} width={26} height={12} rx={6} />
          <rect x={18} y={56} width={84} height={12} rx={6} />
        </g>
      ))}
      {tile(248, 'Intensidad', TONES.tarde, (
        <g fill={TONES.tarde}>
          {[10, 20, 32, 46, 62].map((h, i) => (
            <rect key={i} x={22 + i * 17} y={78 - h} width={11} height={h} rx={2} />
          ))}
        </g>
      ))}
      {tile(372, 'Timbre', TONES.ok, (
        <g fill="none" strokeWidth={2.5}>
          <path d={sine} stroke={TONES.ok} />
          <path d={saw} stroke={MUTED} transform="translate(0 22)" />
        </g>
      ))}
    </svg>
  );
}

/** Tono, tono, semitono, tono, tono, tono, semitono: un bloque por paso, el tono el doble de ancho. */
function ScalePattern() {
  const steps = ['T', 'T', 'S', 'T', 'T', 'T', 'S'];
  const names = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'];
  const unit = 40;
  let x = 20;
  const blocks = steps.map((step) => {
    const width = step === 'T' ? unit * 2 : unit;
    const block = { step, x, width };
    x += width;
    return block;
  });
  return (
    <svg viewBox={`0 0 ${x + 20} 92`} className="mx-auto block h-auto w-full max-w-xl" aria-hidden="true" fontFamily={FONT}>
      {blocks.map((block, i) => {
        const color = block.step === 'T' ? TONES.acento : TONES.secundario;
        return (
          <g key={i}>
            <rect x={block.x + 2} y={14} width={block.width - 4} height={34} rx={6} fill={color} fillOpacity={0.18} stroke={color} />
            <text x={block.x + block.width / 2} y={37} fontSize={15} fontWeight={700} fill={color} textAnchor="middle">
              {block.step === 'T' ? 'tono' : 'semi'}
            </text>
          </g>
        );
      })}
      {[...blocks.map((block) => block.x), x].map((bx, i) => (
        <g key={i}>
          <line x1={bx} y1={50} x2={bx} y2={60} stroke={MUTED} />
          <text x={bx} y={78} fontSize={13} fontWeight={600} fill={INK} textAnchor="middle">
            {names[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Las siete letras del cifrado americano con su nombre en español, de Do a Si. */
function ChordLetters() {
  const naming = useSettingsStore((state) => state.naming);
  const pairs = [
    ['C', 'Do'],
    ['D', 'Re'],
    ['E', 'Mi'],
    ['F', 'Fa'],
    ['G', 'Sol'],
    ['A', 'La'],
    ['B', 'Si'],
  ];
  return (
    <svg viewBox="0 0 470 96" className="mx-auto block h-auto w-full max-w-xl" aria-hidden="true" fontFamily={FONT}>
      {pairs.map(([letter, name], i) => (
        <g key={letter} transform={`translate(${6 + i * 66} 6)`}>
          <rect width={60} height={82} rx={10} fill={TONES.acento} fillOpacity={0.08} stroke={TONES.acento} strokeOpacity={0.6} />
          <text x={30} y={42} fontSize={30} fontWeight={700} fill={TONES.acento} textAnchor="middle">
            {letter}
          </text>
          <text x={30} y={68} fontSize={14} fontWeight={600} fill={naming === 'abc' ? MUTED : INK} textAnchor="middle">
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

export const otherImages: Record<string, LessonImageEntry> = {
  'dedos-numeros.svg': { alt: 'Las dos manos con el número de cada dedo: pulgar 1, índice 2, medio 3, anular 4 y meñique 5.', render: () => <Hands /> },
  'propiedades-sonido.svg': { alt: 'Las cuatro propiedades del sonido: altura, duración, intensidad y timbre.', render: () => <SoundProperties /> },
  'patron-escala.svg': { alt: 'El patrón de la escala mayor: tono, tono, semitono, tono, tono, tono, semitono.', render: () => <ScalePattern /> },
  'cifrado.svg': { alt: 'Cifrado americano: C es Do, D es Re, E es Mi, F es Fa, G es Sol, A es La y B es Si.', render: () => <ChordLetters /> },
};
