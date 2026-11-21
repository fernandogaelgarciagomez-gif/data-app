// Detector de acordes y diccionario inverso (docs/modulos/08-herramientas.md).
import { useMemo, useState } from 'react';
import { playNote } from '../../audio/output';
import { unlockAudio } from '../../audio/piano';
import { analyzeChord, chordKeys, chordName, chordSymbol, intervalName, QUALITIES, rootName, type ChordQuality } from '../../music/chords';
import { noteName } from '../../music/notes';
import { StaticStaff } from '../../score/StaticStaff';
import { useKeysStore } from '../../state/keysStore';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';

const QUALITY_ORDER: ChordQuality[] = ['major', 'minor', 'dim', 'aug', '7', 'maj7', 'm7'];
const STAFF_LETTERS =['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Teclas → acorde del pentagrama de las lecciones ("C4+E4+G4/w"), en clave de Fa si todo está abajo del Do central. */
function staffFor(midis: number[]) {
  const name = midis.map((midi) => `${STAFF_LETTERS[midi % 12]}${Math.floor(midi / 12) - 1}`).join('+');
  const low = midis.length > 0 && midis.every((midi) => midi < 60);
  return { clave: low ? ('fa' as const) : ('sol' as const), notas: midis.length ? [`${name}/w`] : [] };
}

function playChord(midis: number[]): void {
  void unlockAudio().then(() => {
    midis.forEach((midi) => playNote(midi, 80, true));
    window.setTimeout(() => midis.forEach((midi) => playNote(midi, 0, false)), 1200);
  });
}

function Detector() {
  const active = useKeysStore((state) => state.active);
  const naming = useSettingsStore((state) => state.naming);
  const held = useMemo(() => Object.keys(active).map(Number).sort((a, b) => a - b), [active]);
  const chord = analyzeChord(held, naming);
  const staff = useMemo(() => staffFor(held), [held]);
  const distinct = new Set(held.map((midi) => midi % 12)).size;

  let title = 'Presiona varias teclas a la vez';
  let detail = 'Con tres o más notas distintas, Bit te dice qué acorde es.';
  if (chord) {
    title = chord.name;
    detail = chord.inversionName ? `Cifrado ${chord.symbol} · ${chord.inversionName}` : `Cifrado ${chord.symbol} · el bajo no es nota del acorde`;
  } else if (held.length === 1) {
    title = noteName(held[0], naming);
    detail = 'Una sola nota. Agrega más para formar un acorde.';
  } else if (distinct === 2 || (held.length === 2 && distinct === 1)) {
    title = intervalName(held[0], held[held.length - 1]);
    detail = 'Dos notas forman un intervalo. Con una tercera nota distinta ya es un acorde.';
  } else if (held.length > 0) {
    title = 'Acorde sin nombre conocido';
    detail = 'Esas notas no forman una tríada ni una séptima. Prueba quitar una.';
  }

  return (
    <Card title="Detector">
      <div className="grid items-center gap-4 md:grid-cols-[1fr_minmax(0,320px)]">
        <div aria-live="polite">
          <p className="texto-neon font-titulo text-4xl font-bold">{chord ? chord.symbol : held.length ? '…' : '—'}</p>
          <p className="mt-2 font-titulo text-2xl">{title}</p>
          <p className="mt-1 text-texto-2">{detail}</p>
          {held.length > 0 && <p className="mt-2 font-datos text-sm text-acento">{held.map((midi) => noteName(midi, naming)).join(' · ')}</p>}
        </div>
        <StaticStaff staff={staff} />
      </div>
    </Card>
  );
}

function Dictionary({ onShow }: { onShow: (midis: number[]) => void }) {
  const naming = useSettingsStore((state) => state.naming);
  const [root, setRoot] = useState(0);
  const [quality, setQuality] = useState<ChordQuality>('major');
  const keys = useMemo(() => chordKeys(root, quality), [root, quality]);
  const staff = useMemo(() => staffFor(keys), [keys]);

  const choose = (nextRoot: number, nextQuality: ChordQuality) => {
    setRoot(nextRoot);
    setQuality(nextQuality);
    onShow(chordKeys(nextRoot, nextQuality));
  };

  return (
    <Card title="Diccionario de acordes">
      <p className="mb-3 text-texto-2">Elige un acorde y se iluminan sus teclas en el teclado de abajo.</p>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Fundamental">
          {Array.from({ length: 12 }, (_, pc) => (
            <button
              key={pc}
              type="button"
              aria-pressed={root === pc}
              onClick={() => choose(pc, quality)}
              className={`min-w-14 rounded-md border px-2 py-1.5 font-datos text-sm transition ${
                root === pc ? 'border-primario bg-primario/20 text-texto' : 'border-linea text-texto-2 hover:border-primario hover:text-texto'
              }`}
            >
              {rootName(pc, naming)}
            </button>
          ))}
        </div>
        <Toggle
          label="Tipo"
          value={quality}
          onChange={(next) => choose(root, next)}
          options={QUALITY_ORDER.map((id) => ({ value: id, text: QUALITIES.find((item) => item.id === id)!.suffix || 'mayor' }))}
        />
        <div className="grid items-center gap-4 md:grid-cols-[1fr_minmax(0,320px)]">
          <div>
            <p className="font-titulo text-2xl">
              {chordName(root, quality, naming)} <span className="font-datos text-lg text-acento">({chordSymbol(root, quality)})</span>
            </p>
            <p className="mt-1 text-texto-2">Notas: {keys.map((midi) => noteName(midi, naming, false)).join(', ')}</p>
            <Button variant="secondary" className="mt-3" onClick={() => playChord(keys)} data-sonido="no">
              🔊 Escuchar
            </Button>
          </div>
          <StaticStaff staff={staff} />
        </div>
      </div>
    </Card>
  );
}

export function ChordTool() {
  const [shown, setShown] = useState<number[]>([]);
  return (
    <div className="space-y-3">
      <div className="grid gap-4 xl:grid-cols-2">
        <Detector />
        <Dictionary onShow={setShown} />
      </div>
      <LiveKeyboard compact expected={shown} />
    </div>
  );
}
