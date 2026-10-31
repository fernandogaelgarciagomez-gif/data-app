import { useEffect, useRef, useState } from 'react';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { addNote, type Chord } from '../../score/liveNotes';
import { LiveStaff } from '../../score/LiveStaff';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { MiniBit } from '../../ui/MiniBit';

export function FreePlayScreen() {
  const [chords, setChords] = useState<Chord[]>([]);
  const nextId = useRef(0);
  const naming = useSettingsStore((state) => state.naming);

  useEffect(
    () => midiBus.on('noteOn', (event) => setChords((current) => addNote(current, event.midi, event.t, nextId.current++))),
    [],
  );

  const last = chords[chords.length - 1];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="etiqueta mb-2">Modo libre</p>
          <h1 className="texto-neon font-titulo text-4xl font-bold">Tocar libre</h1>
          <p className="mt-1 text-texto-2">Toca lo que quieras: cada nota aparece en el pentagrama al instante.</p>
        </div>
        <div className="flex items-end gap-4">
          <Button variant="secondary" onClick={() => setChords([])} disabled={chords.length === 0}>
            Borrar pentagrama
          </Button>
          {/* Aquí no hay calificación: Bit baila con lo que tocas */}
          <MiniBit view="full" dance size="size-28" className="-my-4" />
        </div>
      </header>

      <Card title="Pentagrama en vivo">
        <LiveStaff chords={chords} />
        <p className="mt-2 min-h-6 font-datos text-sm text-texto-2" aria-live="polite">
          {last ? (
            <>
              Última: <span className="text-secundario">{last.midis.map((midi) => noteName(midi, naming)).join(' + ')}</span>
            </>
          ) : (
            'Las notas del Do central hacia arriba van en clave de Sol; las de abajo, en clave de Fa.'
          )}
        </p>
      </Card>

      <LiveKeyboard />
    </div>
  );
}
