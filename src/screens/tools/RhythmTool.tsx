// Lectura de ritmo (docs/modulos/08-herramientas.md, "Lee el compás"): la app escribe dos compases, cuenta uno
// con el metrónomo y el alumno toca el ritmo en cualquier tecla. La lógica está en src/tools/rhythm.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { atAudioTime, scheduleAt, setClickVolume, startClock, stopClock } from '../../audio/clock';
import { midiBus } from '../../midi/bus';
import { starsFor, windowsFor } from '../../practice/grader';
import { SAME_HIT_MS } from '../../practice/pulse';
import { StaticStaff } from '../../score/StaticStaff';
import { useSettingsStore } from '../../state/settingsStore';
import {
  RHYTHM_BARS,
  RHYTHM_BEATS,
  RHYTHM_COUNT_IN_BARS,
  RHYTHM_LEVEL_TEXT,
  RHYTHM_TEMPOS,
  gradeRhythm,
  makeRhythm,
  rhythmOnsets,
  rhythmStaffNotes,
  type RhythmGrade,
  type RhythmLevel,
  type RhythmVerdict,
} from '../../tools/rhythm';
import { BeatLights } from '../../ui/BeatLights';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';
import { Stars } from '../score/ResultsPanel';

type Phase = 'ready' | 'count-in' | 'playing' | 'done';

// La marca acompaña al color: la calificación no se distingue solo por color
const VERDICT: Record<RhythmVerdict, { mark: string; text: string; className: string }> = {
  'on-time': { mark: '✓', text: 'a tiempo', className: 'border-ok/60 bg-ok/10 text-ok' },
  early: { mark: '←', text: 'adelantado', className: 'border-tarde/60 bg-tarde/10 text-tarde' },
  late: { mark: '→', text: 'atrasado', className: 'border-tarde/60 bg-tarde/10 text-tarde' },
  missed: { mark: '✕', text: 'sin tocar', className: 'border-error/60 bg-error/10 text-error' },
};

export function RhythmTool() {
  const [level, setLevel] = useState<RhythmLevel>(1);
  const [bpm, setBpm] = useState(72);
  const [rhythm, setRhythm] = useState(() => makeRhythm(1));
  const [phase, setPhase] = useState<Phase>('ready');
  const [click, setClick] = useState<number | null>(null);
  const [grade, setGrade] = useState<RhythmGrade | null>(null);
  // El primer tiempo del primer compás, en el reloj de las notas tocadas; null si no hay una pasada corriendo
  const startPerf = useRef<number | null>(null);
  const taps = useRef<number[]>([]);
  const beatMs = 60000 / bpm;
  const onsets = useMemo(() => rhythmOnsets(rhythm), [rhythm]);
  const staves = useMemo(() => rhythm.map((bar) => ({ clave: 'ninguna' as const, notas: rhythmStaffNotes(bar) })), [rhythm]);
  const running = phase === 'count-in' || phase === 'playing';

  const halt = () => {
    stopClock();
    startPerf.current = null;
    setClick(null);
  };
  useEffect(() => halt, []);

  const newRhythm = (nextLevel = level) => {
    halt();
    setRhythm(makeRhythm(nextLevel));
    setGrade(null);
    setPhase('ready');
  };

  const stop = () => {
    halt();
    setPhase('ready');
  };

  const start = async () => {
    halt();
    setGrade(null);
    taps.current = [];
    setPhase('count-in');
    const settings = useSettingsStore.getState();
    setClickVolume(settings.metronome.volume);
    const clock = await startClock({ bpm, clicksPerBar: RHYTHM_BEATS, onClick: setClick });
    // Se detuvo o se volvió a empezar mientras arrancaba
    if (clock.cancelled) return;
    const countInBeats = RHYTHM_COUNT_IN_BARS * RHYTHM_BEATS;
    const first = clock.startPerf + countInBeats * beatMs;
    startPerf.current = first;
    const windows = windowsFor(settings.level, bpm);
    const at = (beats: number) => ((countInBeats + beats) * beatMs) / 1000;
    const stillThis = () => startPerf.current === first;

    scheduleAt(at(0), (time) => atAudioTime(time, () => stillThis() && setPhase('playing')));
    // Termina cuando pasa la ventana de la última nota
    scheduleAt(at(RHYTHM_BARS * RHYTHM_BEATS) + windows.late / 1000, (time) =>
      atAudioTime(time, () => {
        if (!stillThis()) return;
        const played = taps.current.map((t) => t - settings.latencyMs - first);
        setGrade(gradeRhythm(onsets.map((beat) => beat * beatMs), played, windows));
        halt();
        setPhase('done');
      }),
    );
  };

  // Cualquier tecla cuenta como un golpe; un acorde o dos teclas casi juntas, como uno solo
  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        if (startPerf.current === null) return;
        const last = taps.current[taps.current.length - 1];
        if (last !== undefined && event.t - last < SAME_HIT_MS) return;
        // Lo tocado durante el conteo no cuenta, salvo que caiga justo antes del primer tiempo
        if (event.t < startPerf.current - beatMs / 2) return;
        taps.current.push(event.t);
      }),
    [beatMs],
  );

  let hitIndex = 0;
  const stars = grade ? starsFor(grade.precision) : 0;

  return (
    <div className="space-y-3">
      <Card title="Lee el ritmo">
        <div className="mb-3 flex flex-wrap items-end gap-4">
          <Toggle
            label="Nivel"
            value={level}
            onChange={(value) => {
              setLevel(value);
              newRhythm(value);
            }}
            options={[
              { value: 1, text: '1' },
              { value: 2, text: '2' },
              { value: 3, text: '3' },
            ]}
          />
          <Toggle label="Tempo" value={bpm} onChange={(value) => !running && setBpm(value)} options={RHYTHM_TEMPOS.map((value) => ({ value, text: String(value) }))} />
          <Button onClick={running ? stop : () => void start()} className="min-w-32" data-sonido="no">
            {running ? '■ Detener' : grade ? '▶ Otra vez' : '▶ Empezar'}
          </Button>
          <Button variant="secondary" onClick={() => newRhythm()} disabled={running}>
            Otro ritmo
          </Button>
          <BeatLights perBar={RHYTHM_BEATS} click={click} countIn={phase === 'count-in'} />
        </div>

        <p className="mb-2 text-texto-2">
          Nivel {level}: {RHYTHM_LEVEL_TEXT[level].toLowerCase()}. El metrónomo cuenta un compás y luego tocas el ritmo en cualquier tecla, sin detenerte.
        </p>

        {/* data-golpes y data-pulso: los tiempos de cada golpe y lo que dura un tiempo, para las pruebas de interfaz */}
        <div className="grid gap-2 md:grid-cols-2" data-golpes={onsets.join(' ')} data-pulso={beatMs} data-fase={phase}>
          {rhythm.map((bar, barIndex) => (
            <div key={barIndex} className="rounded-md border border-linea bg-fondo/40 p-2">
              <StaticStaff staff={staves[barIndex]} />
              <ol className="flex min-h-9 flex-wrap justify-center gap-1.5" aria-label={`Compás ${barIndex + 1}`}>
                {bar.map((cell, cellIndex) => {
                  if (cell.rest) {
                    return (
                      <li key={cellIndex} className="rounded border border-linea px-2 py-1 font-datos text-sm text-texto-2">
                        silencio
                      </li>
                    );
                  }
                  const hit = grade?.hits[hitIndex++];
                  if (!hit) return null;
                  const verdict = VERDICT[hit.verdict];
                  return (
                    <li key={cellIndex} className={`rounded border px-2 py-1 font-datos text-sm ${verdict.className}`}>
                      {verdict.mark} {verdict.text}
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>

        <div className="mt-2 min-h-10" aria-live="polite">
          {phase === 'count-in' && <p className="font-titulo text-xl text-tarde">Escucha el conteo: 1, 2, 3, 4…</p>}
          {phase === 'playing' && <p className="font-titulo text-xl text-acento">¡Toca!</p>}
          {grade && (
            <div className="flex flex-wrap items-center gap-4">
              <Stars count={stars} />
              <p className="font-titulo text-xl">
                {Math.round(grade.precision * 100)} % · {grade.hits.filter((hit) => hit.verdict === 'on-time').length} de {grade.hits.length} a tiempo
                {grade.extra > 0 ? ` · ${grade.extra} ${grade.extra === 1 ? 'golpe' : 'golpes'} de más` : ''}
              </p>
            </div>
          )}
        </div>
      </Card>
      <LiveKeyboard compact />
    </div>
  );
}
