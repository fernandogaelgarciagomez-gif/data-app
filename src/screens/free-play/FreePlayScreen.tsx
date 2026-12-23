import { useEffect, useMemo, useRef, useState } from 'react';
import { setClickVolume, startClock, stopClock } from '../../audio/clock';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { addNote, rhythmFor, type Chord } from '../../score/liveNotes';
import { LiveStaff } from '../../score/LiveStaff';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { MiniBit } from '../../ui/MiniBit';

const TEMPOS = [50, 60, 72, 80, 90, 100, 120];

export function FreePlayScreen() {
  const [chords, setChords] = useState<Chord[]>([]);
  // Con ritmo: el metrónomo suena y lo que tocas se escribe con figuras redondeadas a corcheas
  const [rhythmOn, setRhythmOn] = useState(false);
  const [bpm, setBpm] = useState(72);
  const [clockStart, setClockStart] = useState<number | null>(null);
  const nextId = useRef(0);
  const naming = useSettingsStore((state) => state.naming);

  useEffect(
    () => midiBus.on('noteOn', (event) => setChords((current) => addNote(current, event.midi, event.t, nextId.current++))),
    [],
  );

  // El reloj del metrónomo arranca con el ritmo y se detiene al apagarlo, al cambiar el tempo o al salir
  useEffect(() => {
    if (!rhythmOn) return;
    let active = true;
    setChords([]);
    setClockStart(null);
    setClickVolume(useSettingsStore.getState().metronome.volume);
    void startClock({ bpm, clicksPerBar: 4 }).then((clock) => {
      if (active && !clock.cancelled) setClockStart(clock.startPerf);
    });
    return () => {
      active = false;
      stopClock();
      setClockStart(null);
    };
  }, [rhythmOn, bpm]);

  const rhythm = useMemo(() => (rhythmOn && clockStart !== null ? rhythmFor(chords, clockStart, bpm) : undefined), [rhythmOn, clockStart, chords, bpm]);
  const last = chords[chords.length - 1];

  return (
    // Pestaña de Ejercicios: barra, pentagrama y teclado caben juntos en la ventana
    <div className="flex min-h-0 flex-1 flex-col gap-3 celular:overflow-y-auto">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 celular:gap-2">
        <p className="celular:hidden text-texto-2">Toca lo que quieras: cada nota aparece en el pentagrama al instante.</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setRhythmOn(!rhythmOn)} aria-pressed={rhythmOn} data-sonido="no">
              {rhythmOn ? '♩ Ritmo encendido' : '♩ Escribir con ritmo'}
            </Button>
            {rhythmOn && (
              <label className="flex items-center gap-2 text-sm">
                <span className="etiqueta">Tempo</span>
                <select
                  className="rounded-md border border-linea bg-superficie-2 px-2 py-1 text-texto"
                  value={bpm}
                  onChange={(event) => setBpm(Number(event.target.value))}
                >
                  {TEMPOS.map((value) => (
                    <option key={value} value={value}>
                      {value} BPM
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <Button variant="secondary" onClick={() => setChords([])} disabled={chords.length === 0}>
            Borrar pentagrama
          </Button>
          {/* Aquí no hay calificación: Bit baila con lo que tocas */}
          <MiniBit view="full" dance size="size-16" className="-my-2" />
        </div>
      </header>

      <Card title="Pentagrama en vivo" className="min-h-0 shrink celular:shrink-0">
        <LiveStaff chords={chords} rhythm={rhythm} />
        <p className="mt-2 min-h-6 font-datos text-sm text-texto-2" aria-live="polite">
          {last ? (
            <>
              Última: <span className="text-secundario">{last.midis.map((midi) => noteName(midi, naming)).join(' + ')}</span>
            </>
          ) : rhythmOn ? (
            'Toca siguiendo el metrónomo: cada nota se escribe con su figura, redondeada a corcheas.'
          ) : (
            'Las notas del Do central hacia arriba van en clave de Sol; las de abajo, en clave de Fa.'
          )}
        </p>
      </Card>

      <div className="mt-auto shrink-0 celular:sticky celular:bottom-0 celular:z-10 celular:bg-fondo">
        <LiveKeyboard compact />
      </div>
    </div>
  );
}
