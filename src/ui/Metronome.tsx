import { useEffect, useRef, useState } from 'react';
import { setClickVolume, setClockBpm, startClock, stopClock } from '../audio/clock';
import { clampBpm, clicksPerBar, METERS, tapTempo, type Subdivision } from '../practice/metronome';
import { useMidiStore } from '../state/midiStore';
import { useSettingsStore } from '../state/settingsStore';
import { BeatLights } from './BeatLights';
import { Button } from './Button';
import { Toggle } from './Toggle';

/** Por dónde suena el clic: por el teclado (batería del canal 10), por la laptop o por los dos. */
export function ClickOutputToggle() {
  const output = useSettingsStore((state) => state.metronome.output);
  const setMetronome = useSettingsStore((state) => state.setMetronome);
  const hasOutput = useMidiStore((state) => state.outputId !== null);
  return (
    <div>
      <Toggle
        label="Sonido del clic"
        value={output}
        options={[
          { value: 'keyboard', text: 'Teclado' },
          { value: 'laptop', text: 'Laptop' },
          { value: 'both', text: 'Ambos' },
        ]}
        onChange={(value) => setMetronome({ output: value })}
      />
      {output !== 'laptop' && !hasOutput && (
        <p className="mt-2 text-xs text-tarde">El teclado no está conectado: mientras tanto, el clic suena en la laptop.</p>
      )}
    </div>
  );
}

/** Metrónomo suelto (docs/modulos/04-metronomo.md). */
export function Metronome() {
  const { bpm, meter, subdivision, volume } = useSettingsStore((state) => state.metronome);
  const setMetronome = useSettingsStore((state) => state.setMetronome);
  const [running, setRunning] = useState(false);
  const [click, setClick] = useState<number | null>(null);
  const taps = useRef<number[]>([]);
  const perBar = clicksPerBar(meter);

  const start = () =>
    void startClock({ bpm, clicksPerBar: perBar, subdivision, onClick: setClick }).then(() => setRunning(true));

  const stop = () => {
    stopClock();
    setRunning(false);
    setClick(null);
  };

  // El compás y la subdivisión cambian el patrón: se reinicia. El tempo cambia sin detenerse.
  const runningRef = useRef(running);
  runningRef.current = running;
  useEffect(() => {
    if (runningRef.current) start();
  }, [meter, subdivision]); // start lee el tempo actual; cambiar el tempo no reinicia
  useEffect(() => {
    if (runningRef.current) setClockBpm(bpm);
  }, [bpm]);
  useEffect(() => setClickVolume(volume), [volume]);
  useEffect(() => stopClock, []);

  const changeBpm = (delta: number) => setMetronome({ bpm: clampBpm(bpm + delta) });

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current.slice(-7), now];
    const tapped = tapTempo(taps.current);
    if (tapped !== null) setMetronome({ bpm: tapped });
  };

  const subdivisionOptions: { value: Subdivision; text: string }[] =
    meter === '6/8'
      ? [
          { value: 1, text: 'No' },
          { value: 3, text: 'Corcheas' },
        ]
      : [
          { value: 1, text: 'No' },
          { value: 2, text: 'Corcheas' },
          { value: 3, text: 'Tresillos' },
        ];

  return (
    <div className="grid gap-6 md:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-center gap-4">
        <div className="flex items-baseline gap-2">
          <span className="texto-neon font-datos text-6xl tabular-nums">{bpm}</span>
          <span className="etiqueta">BPM{meter === '6/8' ? ' (♩.)' : ''}</span>
        </div>
        <div className="flex gap-1.5">
          {[-5, -1, 1, 5].map((delta) => (
            <Button key={delta} variant="secondary" className="px-3!" onClick={() => changeBpm(delta)} aria-label={`${delta > 0 ? 'Subir' : 'Bajar'} ${Math.abs(delta)} BPM`}>
              {delta > 0 ? `+${delta}` : `−${-delta}`}
            </Button>
          ))}
        </div>
        <div className="flex h-10 items-center gap-4">
          <BeatLights perBar={perBar} click={running ? click : null} />
          <span className="w-6 font-datos text-2xl tabular-nums text-acento" aria-live="off">
            {running && click !== null ? (click % perBar) + 1 : ''}
          </span>
        </div>
        <div className="flex gap-2">
          <Button onClick={running ? stop : start} className="min-w-28">
            {running ? '⏸ Detener' : '▶ Iniciar'}
          </Button>
          <Button variant="secondary" onClick={tap} title="Toca 4 veces al ritmo que quieras">
            Tap
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <Toggle label="Compás" value={meter} options={METERS.map((value) => ({ value, text: value }))} onChange={(value) => setMetronome({ meter: value, subdivision: 1 })} />
        <Toggle label="Subdivisión" value={subdivision} options={subdivisionOptions} onChange={(value) => setMetronome({ subdivision: value })} />
        <label className="flex flex-col gap-2">
          <span className="etiqueta flex justify-between">
            <span>Volumen del metrónomo</span>
            <span className="text-texto">{volume}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            onChange={(event) => setMetronome({ volume: Number(event.target.value) })}
            className="accent-primario"
          />
        </label>
        <ClickOutputToggle />
        <p className="text-xs text-texto-2">El tiempo 1 suena distinto: en el teclado es una campana. El volumen del clic va aparte del de la música.</p>
      </div>
    </div>
  );
}
