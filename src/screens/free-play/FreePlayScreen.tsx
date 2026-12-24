import { useEffect, useMemo, useRef, useState } from 'react';
import { setClickVolume, startClock, stopClock } from '../../audio/clock';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { addNote, rhythmFor, type Chord } from '../../score/liveNotes';
import { LiveStaff } from '../../score/LiveStaff';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { FullscreenButton } from '../../ui/FullscreenButton';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { MiniBit } from '../../ui/MiniBit';
import { usePhoneWidth } from '../../ui/usePhone';

const TEMPOS = [50, 60, 72, 80, 90, 100, 120];

export function FreePlayScreen() {
  const [chords, setChords] = useState<Chord[]>([]);
  // Con ritmo: el metrónomo suena y lo que tocas se escribe con figuras redondeadas a corcheas
  const [rhythmOn, setRhythmOn] = useState(false);
  const [bpm, setBpm] = useState(72);
  const [clockStart, setClockStart] = useState<number | null>(null);
  const nextId = useRef(0);
  const naming = useSettingsStore((state) => state.naming);
  const phone = usePhoneWidth() !== null;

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
    // Pestaña de Ejercicios: barra, pentagrama y teclado caben juntos en la ventana. En un celular acostado, los botones van al lado del pentagrama
    <div className="flex min-h-0 flex-1 flex-col gap-3 celular:gap-2 acostado:grid acostado:grid-cols-[minmax(0,1fr)_auto] acostado:grid-rows-[minmax(0,1fr)_auto]">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 celular:gap-2 acostado:order-2 acostado:self-start">
        <p className="celular:hidden text-texto-2">Toca lo que quieras: cada nota aparece en el pentagrama al instante.</p>
        <div className="flex flex-wrap items-center gap-4 celular:gap-2 acostado:flex-col acostado:items-stretch">
          <div className="flex items-center gap-2 acostado:flex-col acostado:items-stretch">
            <Button variant="secondary" onClick={() => setRhythmOn(!rhythmOn)} aria-pressed={rhythmOn} data-sonido="no">
              {phone ? (rhythmOn ? '♩ Con ritmo' : '♩ Ritmo') : rhythmOn ? '♩ Ritmo encendido' : '♩ Escribir con ritmo'}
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
          <FullscreenButton />
          <Button variant="secondary" onClick={() => setChords([])} disabled={chords.length === 0}>
            {phone ? 'Borrar' : 'Borrar pentagrama'}
          </Button>
          {/* Aquí no hay calificación: Bit baila con lo que tocas */}
          <MiniBit view="full" dance size="size-16" className="-my-2 acostado:hidden" />
        </div>
      </header>

      {/* En un celular el pentagrama ocupa lo que dejan la barra y el teclado, y se encoge para caber */}
      <Card
        title={phone ? undefined : 'Pentagrama en vivo'}
        className="min-h-0 shrink celular:max-h-80 celular:flex-1 parado:min-h-32 celular:[&>.tarjeta-cuerpo]:flex celular:[&>.tarjeta-cuerpo]:h-full celular:[&>.tarjeta-cuerpo]:flex-col celular:[&>.tarjeta-cuerpo]:p-2 acostado:[&>.tarjeta-cuerpo]:py-0"
      >
        <div className="celular:min-h-0 celular:flex-1">
          <LiveStaff chords={chords} rhythm={rhythm} fit={phone} />
        </div>
        <p className="mt-2 min-h-6 font-datos text-sm text-texto-2 celular:mt-0 celular:text-xs acostado:hidden" aria-live="polite">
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

      <div className="mt-auto shrink-0 acostado:order-3 acostado:col-span-2">
        <LiveKeyboard compact />
      </div>
    </div>
  );
}
