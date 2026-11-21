import { useEffect, useRef, useState } from 'react';
import { previewClick, setClickVolume, setClockBpm, startClock, stopClock } from '../audio/clock';
import {
  barMuted,
  BPM_MAX,
  BPM_MIN,
  clampBpm,
  clicksPerBar,
  isCompound,
  METERS,
  METRONOME_SOUNDS,
  nextBeatState,
  patternFor,
  tapTempo,
  tempoMarking,
  trainerBpm,
  type BeatState,
  type Subdivision,
} from '../practice/metronome';
import { midiBus } from '../midi/bus';
import { windowsFor } from '../practice/grader';
import { gridOffset, judgePulse, pulseSummary, SAME_HIT_MS, type PulseHit, type PulseVerdict } from '../practice/pulse';
import { useMidiStore } from '../state/midiStore';
import { useSettingsStore } from '../state/settingsStore';
import { Button } from './Button';
import { Card } from './Card';
import { Tabs } from './Tabs';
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
        <p className="mt-2 text-sm text-tarde">El teclado no está conectado: mientras tanto, el clic suena en la laptop.</p>
      )}
    </div>
  );
}

/** Lista de sonidos del metrónomo; al elegir uno se escucha. */
export function ClickSoundPicker({ showLabel = true }: { showLabel?: boolean }) {
  const sound = useSettingsStore((state) => state.metronome.sound);
  const setMetronome = useSettingsStore((state) => state.setMetronome);
  return (
    <fieldset>
      <legend className={showLabel ? 'etiqueta mb-2' : 'sr-only'}>Sonido</legend>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {METRONOME_SOUNDS.map((item) => (
          <button
            key={item.id}
            type="button"
            data-sonido="no"
            aria-pressed={sound === item.id}
            onClick={() => {
              setMetronome({ sound: item.id });
              void previewClick();
            }}
            className={`rounded-md border px-3 py-2 text-left text-sm transition ${
              sound === item.id ? 'border-primario bg-primario/20 text-texto' : 'border-linea text-texto-2 hover:border-primario hover:text-texto'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const STATE_TEXT: Record<BeatState, string> = { accent: 'acento', beat: 'normal', mute: 'silencio' };

/** Pulsos grandes: el que suena se ilumina; al tocarlos cambian entre acento, normal y silencio. */
function BeatPads({ pattern, current, onToggle }: { pattern: BeatState[]; current: number | null; onToggle: (index: number) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      {pattern.map((state, i) => {
        const on = current === i;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onToggle(i)}
            aria-label={`Pulso ${i + 1}: ${STATE_TEXT[state]}. Toca para cambiarlo`}
            className={`flex size-14 items-center justify-center rounded-full border-2 font-datos text-lg transition-[transform,background-color,box-shadow] duration-100 ${
              state === 'mute'
                ? 'border-dashed border-linea text-texto-2'
                : state === 'accent'
                  ? 'border-secundario text-texto'
                  : 'border-acento/60 text-texto'
            } ${on && state !== 'mute' ? (state === 'accent' ? 'scale-110 bg-secundario/70 shadow-[0_0_22px_var(--color-secundario)]' : 'scale-110 bg-acento/60 shadow-[0_0_18px_var(--color-acento)]') : 'bg-fondo/40'} ${on && state === 'mute' ? 'scale-105 border-texto-2' : ''}`}
          >
            {state === 'mute' ? '✕' : i + 1}
          </button>
        );
      })}
    </div>
  );
}

/** Dónde está el pulso ahora: el último que sonó (reloj de performance.now()) y lo que dura cada uno. */
type BeatClock = { lastBeat: number | null; period: number };

const VERDICT_TEXT: Record<PulseVerdict, { text: string; mark: string; color: string }> = {
  'on-time': { text: 'A tiempo', mark: '✓', color: 'text-ok' },
  early: { text: 'Adelantada', mark: '◷', color: 'text-tarde' },
  late: { text: 'Atrasada', mark: '◷', color: 'text-tarde' },
  off: { text: 'Fuera de tiempo', mark: '✗', color: 'text-error' },
};
const VERDICT_DOT: Record<PulseVerdict, string> = { 'on-time': 'bg-ok', early: 'bg-tarde', late: 'bg-tarde', off: 'bg-error' };
const signed = (ms: number) => `${ms > 0 ? '+' : ms < 0 ? '−' : ''}${Math.abs(Math.round(ms))} ms`;

/** Revisa cada nota que tocas contra el pulso (o la subdivisión) mientras suena el metrónomo. */
function PulseCheck({ running, runId, beatClock }: { running: boolean; runId: number; beatClock: { current: BeatClock } }) {
  const { pulseCheck, pulseGrid, subdivision, bpm } = useSettingsStore((state) => state.metronome);
  const level = useSettingsStore((state) => state.level);
  const setMetronome = useSettingsStore((state) => state.setMetronome);
  const [hits, setHits] = useState<PulseHit[]>([]);
  const lastHit = useRef(-Infinity);
  const divisions = pulseGrid === 'sub' ? subdivision : 1;
  const step = 60000 / bpm / divisions;
  const windows = windowsFor(level, bpm);
  const range = Math.min(windows.late, step / 2);

  useEffect(() => setHits([]), [runId]);

  useEffect(() => {
    if (!running || !pulseCheck) return;
    return midiBus.on('noteOn', (event) => {
      const { lastBeat, period } = beatClock.current;
      if (lastBeat === null) return;
      // Un acorde o las dos manos juntas cuentan como un solo golpe
      if (event.t - lastHit.current < SAME_HIT_MS) return;
      lastHit.current = event.t;
      const settings = useSettingsStore.getState();
      const grid = settings.metronome.pulseGrid === 'sub' ? settings.metronome.subdivision : 1;
      const offset = gridOffset(event.t - settings.latencyMs, lastBeat, period, grid);
      const verdict = judgePulse(offset, windowsFor(settings.level, settings.metronome.bpm), period / grid);
      setHits((list) => [...list.slice(-199), { offset, verdict }]);
    });
  }, [running, pulseCheck, beatClock]);

  const summary = pulseSummary(hits);
  const last = hits[hits.length - 1];
  const recent = hits.slice(-12);

  return (
    <Card title="Tu pulso">
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={pulseCheck} onChange={(event) => setMetronome({ pulseCheck: event.target.checked })} className="accent-primario" />
            Revisar si cada nota cae a tiempo
          </label>
          <Toggle
            label="Comparar con"
            value={pulseGrid}
            onChange={(value) => setMetronome({ pulseGrid: value })}
            options={[
              { value: 'beat', text: 'El pulso' },
              { value: 'sub', text: 'La subdivisión' },
            ]}
          />
        </div>

        {pulseCheck && (
          <>
            <div className="grid items-center gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
              <div className="text-center sm:text-left" aria-live="polite">
                {last ? (
                  <>
                    <p className={`font-titulo text-2xl ${VERDICT_TEXT[last.verdict].color}`}>
                      {VERDICT_TEXT[last.verdict].mark} {VERDICT_TEXT[last.verdict].text}
                    </p>
                    <p className="font-datos text-sm text-texto-2">{signed(last.offset)}</p>
                  </>
                ) : (
                  <p className="text-sm text-texto-2">{running ? 'Toca una tecla con cada pulso.' : 'Inicia el metrónomo y toca una tecla con cada pulso.'}</p>
                )}
              </div>
              {/* Regla de tiempo: a la izquierda adelantado, a la derecha atrasado; la zona verde es "a tiempo" */}
              <div>
                <div className="relative h-10 rounded-md border border-linea bg-fondo/40" aria-hidden="true">
                  <div
                    className="absolute inset-y-0 bg-ok/15"
                    style={{ left: `${50 - (Math.min(windows.onTime, step / 3) / range) * 50}%`, right: `${50 - (Math.min(windows.onTime, step / 3) / range) * 50}%` }}
                  />
                  <div className="absolute inset-y-0 left-1/2 w-px bg-texto/60" />
                  {recent.map((hit, i) => (
                    <span
                      key={hits.length - recent.length + i}
                      className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${VERDICT_DOT[hit.verdict]}`}
                      style={{ left: `${50 + (Math.max(-range, Math.min(range, hit.offset)) / range) * 50}%`, opacity: 0.25 + (0.75 * (i + 1)) / recent.length }}
                    />
                  ))}
                </div>
                <div className="mt-1 flex justify-between font-datos text-sm text-texto-2">
                  <span>◀ antes</span>
                  <span>pulso</span>
                  <span>después ▶</span>
                </div>
              </div>
            </div>

            {summary.count > 0 && (
              <dl className="grid grid-cols-2 gap-3 font-datos text-sm sm:grid-cols-4">
                <div>
                  <dt className="etiqueta">Golpes</dt>
                  <dd className="text-xl">{summary.count}</dd>
                </div>
                <div>
                  <dt className="etiqueta">A tiempo</dt>
                  <dd className="text-xl text-ok">{Math.round(summary.onTime * 100)}%</dd>
                </div>
                <div>
                  <dt className="etiqueta">Promedio</dt>
                  <dd className="text-xl">{signed(summary.mean)}</dd>
                </div>
                <div>
                  <dt className="etiqueta">Regularidad</dt>
                  <dd className="text-xl">±{Math.round(summary.spread)} ms</dd>
                </div>
              </dl>
            )}
            {summary.count >= 8 && (
              <p className="text-sm">
                {summary.tendency === 'adelantas'
                  ? 'Te estás adelantando un poco. Escucha el clic y espéralo.'
                  : summary.tendency === 'atrasas'
                    ? 'Vas un poco atrás del clic. Prepara el dedo antes de que suene.'
                    : '¡Vas parejo con el pulso!'}
              </p>
            )}
            <p className="text-sm text-texto-2">
              Cuenta cualquier tecla, también en los pulsos y compases en silencio. Usa la exigencia y la latencia de Ajustes.
            </p>
          </>
        )}
      </div>
    </Card>
  );
}

const TIMER_OPTIONS = [0, 5, 10, 15, 20, 30];

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Metrónomo completo de la pestaña Metrónomo (docs/modulos/04-metronomo.md). */
export function Metronome() {
  const metronome = useSettingsStore((state) => state.metronome);
  const setMetronome = useSettingsStore((state) => state.setMetronome);
  const { bpm, meter, subdivision, volume, trainer, silent, timerMin } = metronome;
  const perBar = clicksPerBar(meter);
  const pattern = patternFor(metronome.pattern, perBar);
  const [running, setRunning] = useState(false);
  const [click, setClick] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const taps = useRef<number[]>([]);
  const startedAt = useRef(0);
  const startBpm = useRef(bpm);
  const beatClock = useRef<BeatClock>({ lastBeat: null, period: 60000 / bpm });
  const [runId, setRunId] = useState(0);
  const [panel, setPanel] = useState<'sonido' | 'ritmo' | 'subida' | 'mudos'>('sonido');

  // El reloj lee el patrón y los compases mudos en cada pulso: los cambios se oyen sin reiniciar
  const live = useRef({ pattern, silent, trainer, perBar });
  live.current = { pattern, silent, trainer, perBar };

  const onClick = (index: number, perfTime: number) => {
    setClick(index);
    beatClock.current = { lastBeat: perfTime, period: 60000 / useSettingsStore.getState().metronome.bpm };
    const { trainer: currentTrainer, perBar: beats } = live.current;
    if (currentTrainer.on && index % beats === 0) {
      const next = trainerBpm(startBpm.current, Math.floor(index / beats), currentTrainer);
      if (next !== useSettingsStore.getState().metronome.bpm) setMetronome({ bpm: next });
    }
  };

  const start = () => {
    startBpm.current = useSettingsStore.getState().metronome.bpm;
    setNotice(null);
    void startClock({
      bpm: startBpm.current,
      clicksPerBar: perBar,
      subdivision,
      onClick,
      beatState: (beat) => live.current.pattern[beat] ?? 'beat',
      barMuted: (bar) => barMuted(bar, live.current.silent),
    }).then((clock) => {
      if (clock.cancelled) return;
      // Antes del primer pulso, la rejilla se cuenta hacia atrás desde él: así una nota adelantada también cuenta
      const period = 60000 / startBpm.current;
      beatClock.current = { lastBeat: clock.startPerf - period, period };
      setRunId((id) => id + 1);
      startedAt.current = performance.now();
      setElapsed(0);
      setRunning(true);
    });
  };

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
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `start` lee el tempo actual; cambiar el tempo no reinicia
  }, [meter, subdivision]);
  useEffect(() => {
    if (runningRef.current) setClockBpm(bpm);
    beatClock.current = { ...beatClock.current, period: 60000 / bpm };
  }, [bpm]);
  useEffect(() => setClickVolume(volume), [volume]);
  useEffect(() => stopClock, []);

  // Tiempo transcurrido y temporizador
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const seconds = (performance.now() - startedAt.current) / 1000;
      setElapsed(seconds);
      const limit = useSettingsStore.getState().metronome.timerMin;
      if (limit > 0 && seconds >= limit * 60) {
        stop();
        setNotice(`¡Listo! Practicaste ${limit} minutos.`);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [running]);

  const changeBpm = (delta: number) => setMetronome({ bpm: clampBpm(useSettingsStore.getState().metronome.bpm + delta) });

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current.slice(-7), now];
    const tapped = tapTempo(taps.current);
    if (tapped !== null) setMetronome({ bpm: tapped });
  };

  // Atajos: Espacio inicia o detiene; flechas arriba y abajo cambian 1 BPM (con Mayús, 5)
  const controls = useRef({ start, stop, changeBpm });
  controls.current = { start, stop, changeBpm };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.code === 'Space') {
        event.preventDefault();
        if (runningRef.current) controls.current.stop();
        else controls.current.start();
      } else if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
        controls.current.changeBpm((event.code === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 5 : 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Cada cambio parte del valor guardado más reciente, no del de esta pantalla
  const setTrainer = (changes: Partial<typeof trainer>) => setMetronome({ trainer: { ...useSettingsStore.getState().metronome.trainer, ...changes } });
  const setSilent = (changes: Partial<typeof silent>) => setMetronome({ silent: { ...useSettingsStore.getState().metronome.silent, ...changes } });

  const togglePad = (index: number) => setMetronome({ pattern: pattern.map((state, i) => (i === index ? nextBeatState(state) : state)) });

  const compound = isCompound(meter);
  const subdivisionOptions: { value: Subdivision; text: string }[] = compound
    ? [
        { value: 1, text: 'No' },
        { value: 3, text: 'Corcheas' },
      ]
    : [
        { value: 1, text: 'No' },
        { value: 2, text: 'Corcheas' },
        { value: 3, text: 'Tresillos' },
        { value: 4, text: 'Semicorcheas' },
      ];

  const bar = running && click !== null ? Math.floor(click / perBar) : null;
  const beatInBar = running && click !== null ? click % perBar : null;
  const barIsMuted = bar !== null && barMuted(bar, silent);

  return (
    // Dos columnas para caber en la ventana: tempo y pulso a la izquierda, los ajustes en pestañas a la derecha
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="space-y-4">
      <Card>
        <div className="grid items-center gap-6 sm:grid-cols-2">
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-baseline gap-2">
              <span className="texto-neon font-datos text-7xl tabular-nums">{bpm}</span>
              <span className="etiqueta">BPM{compound ? ' (♩.)' : ''}</span>
            </div>
            <p className="font-titulo text-lg text-texto-2">{tempoMarking(bpm)}</p>
            <input
              type="range"
              min={BPM_MIN}
              max={BPM_MAX}
              value={bpm}
              onChange={(event) => setMetronome({ bpm: clampBpm(Number(event.target.value)) })}
              aria-label="Tempo"
              className="w-full max-w-sm accent-primario"
            />
            <div className="flex gap-1.5">
              {[-5, -1, 1, 5].map((delta) => (
                <Button key={delta} variant="secondary" className="px-3!" onClick={() => changeBpm(delta)} aria-label={`${delta > 0 ? 'Subir' : 'Bajar'} ${Math.abs(delta)} BPM`}>
                  {delta > 0 ? `+${delta}` : `−${-delta}`}
                </Button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button onClick={running ? stop : start} className="min-w-32" data-sonido="no">
                {running ? '⏸ Detener' : '▶ Iniciar'}
              </Button>
              <Button variant="secondary" onClick={tap} title="Toca 4 veces al ritmo que quieras">
                Tap
              </Button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-4">
            <BeatPads pattern={pattern} current={barIsMuted ? null : beatInBar} onToggle={togglePad} />
            <p className="text-center text-sm text-texto-2">Toca un pulso para cambiarlo: acento, normal o silencio.</p>
            <div className="grid w-full max-w-sm grid-cols-3 gap-2 text-center font-datos">
              <div>
                <p className="etiqueta">Compás</p>
                <p className="text-2xl tabular-nums">{bar !== null ? bar + 1 : '—'}</p>
              </div>
              <div>
                <p className="etiqueta">Tiempo</p>
                <p className="text-2xl tabular-nums text-acento">{beatInBar !== null ? beatInBar + 1 : '—'}</p>
              </div>
              <div>
                <p className="etiqueta">{timerMin > 0 ? 'Falta' : 'Llevas'}</p>
                <p className="text-2xl tabular-nums">{running ? formatTime(timerMin > 0 ? Math.max(0, timerMin * 60 - elapsed) : elapsed) : timerMin > 0 ? `${timerMin}:00` : '0:00'}</p>
              </div>
            </div>
            <div className="min-h-6 text-center text-sm" aria-live="polite">
              {notice && <p className="text-ok">{notice}</p>}
              {!notice && barIsMuted && <p className="text-tarde">Compás en silencio: sigue el pulso por dentro.</p>}
            </div>
          </div>
        </div>
      </Card>

      <PulseCheck running={running} runId={runId} beatClock={beatClock} />
      </div>

      <div className="space-y-3">
      <Tabs
        label="Ajustes del metrónomo"
        selected={panel}
        onSelect={setPanel}
        tabs={[
          { id: 'sonido', label: 'Sonido' },
          { id: 'ritmo', label: 'Ritmo' },
          { id: 'subida', label: 'Subida' },
          { id: 'mudos', label: 'Mudos y tiempo' },
        ]}
      >
        {panel === 'sonido' && (
        <Card title="Sonido">
          <div className="space-y-4">
            <ClickSoundPicker showLabel={false} />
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
            <p className="text-sm text-texto-2">
              El sonido y el volumen se usan también en la práctica en modo tiempo y en la calibración. Por el teclado, cada sonido es una nota de
              batería distinta.
            </p>
          </div>
        </Card>
        )}

        {panel === 'ritmo' && (
        <Card title="Ritmo">
          <div className="space-y-4">
            <Toggle
              label="Compás"
              value={meter}
              options={METERS.map((value) => ({ value, text: value }))}
              onChange={(value) => setMetronome({ meter: value, subdivision: 1, pattern: null })}
            />
            <Toggle label="Subdivisión" value={subdivision} options={subdivisionOptions} onChange={(value) => setMetronome({ subdivision: value })} />
            <p className="text-sm text-texto-2">
              {compound
                ? `En ${meter} el metrónomo marca negras con puntillo: ${perBar} pulsos de tres corcheas.`
                : `En ${meter} el metrónomo marca ${perBar} pulsos por compás.`}
            </p>
          </div>
        </Card>
        )}

        {panel === 'subida' && (
        <Card title="Subida automática">
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={trainer.on} onChange={(event) => setTrainer({ on: event.target.checked })} className="accent-primario" />
              Subir el tempo poco a poco mientras practicas
            </label>
            <div className={`flex flex-wrap items-end gap-4 ${trainer.on ? '' : 'opacity-50'}`}>
              <Toggle
                label="Cada"
                value={trainer.every}
                options={[2, 4, 8].map((value) => ({ value, text: `${value} compases` }))}
                onChange={(value) => setTrainer({ every: value })}
              />
              <Toggle
                label="Sube"
                value={trainer.step}
                options={[1, 2, 5].map((value) => ({ value, text: `+${value}` }))}
                onChange={(value) => setTrainer({ step: value })}
              />
              <label className="flex flex-col gap-1.5">
                <span className="etiqueta">Hasta</span>
                <span className="flex items-center gap-2 text-sm">
                  <input
                    type="number"
                    min={BPM_MIN}
                    max={BPM_MAX}
                    value={trainer.target}
                    onChange={(event) => setTrainer({ target: clampBpm(Number(event.target.value) || trainer.target) })}
                    className="w-20 rounded border border-linea bg-fondo/60 px-2 py-1 font-datos"
                  />
                  BPM
                </span>
              </label>
            </div>
            <p className="text-sm text-texto-2">Empieza en el tempo de la izquierda y se detiene al llegar a la meta.</p>
          </div>
        </Card>
        )}

        {panel === 'mudos' && (
        <Card title="Compases mudos y temporizador">
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={silent.on} onChange={(event) => setSilent({ on: event.target.checked })} className="accent-primario" />
              Callar algunos compases para practicar el pulso interno
            </label>
            <div className={`flex flex-wrap gap-4 ${silent.on ? '' : 'opacity-50'}`}>
              <Toggle
                label="Suenan"
                value={silent.play}
                options={[1, 2, 4].map((value) => ({ value, text: String(value) }))}
                onChange={(value) => setSilent({ play: value })}
              />
              <Toggle
                label="Callan"
                value={silent.mute}
                options={[1, 2, 4].map((value) => ({ value, text: String(value) }))}
                onChange={(value) => setSilent({ mute: value })}
              />
            </div>
            <Toggle
              label="Temporizador"
              value={timerMin}
              options={TIMER_OPTIONS.map((value) => ({ value, text: value === 0 ? 'No' : `${value} min` }))}
              onChange={(value) => setMetronome({ timerMin: value })}
            />
          </div>
        </Card>
        )}
      </Tabs>

      <p className="text-sm text-texto-2">Atajos: Espacio inicia o detiene · ↑ ↓ cambian 1 BPM · con Mayús, 5 BPM.</p>
      </div>
    </div>
  );
}
