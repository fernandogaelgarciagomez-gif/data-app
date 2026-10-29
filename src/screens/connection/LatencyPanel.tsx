import { useEffect, useRef, useState } from 'react';
import { startClock, stopClock } from '../../audio/clock';
import { midiBus } from '../../midi/bus';
import {
  CALIBRATION_BPM,
  CALIBRATION_CLICKS,
  computeLatency,
  pairTaps,
  WARMUP_CLICKS,
  type CalibrationResult,
} from '../../practice/latency';
import { useSettingsStore } from '../../state/settingsStore';
import { BeatLights } from '../../ui/BeatLights';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';

const BEAT_MS = 60000 / CALIBRATION_BPM;

function failureText(result: Extract<CalibrationResult, { ok: false }>): string {
  if (result.reason === 'pocos') return `Solo llegaron ${result.pairs} toques. Toca una tecla en cada clic a partir del quinto.`;
  if (result.reason === 'disperso') return `Los toques quedaron muy separados del clic (±${result.spreadMs} ms). Intenta otra vez, con calma.`;
  return 'El resultado no parece correcto. Intenta otra vez.';
}

/** Calibración de latencia: la app marca 12 clics y el alumno toca una tecla en cada uno. */
export function LatencyPanel() {
  const latencyMs = useSettingsStore((state) => state.latencyMs);
  const setLatencyMs = useSettingsStore((state) => state.setLatencyMs);
  const [running, setRunning] = useState(false);
  const [click, setClick] = useState<number | null>(null);
  const [result, setResult] = useState<CalibrationResult | null>(null);
  const clicks = useRef<number[]>([]);
  const taps = useRef<number[]>([]);
  const finishTimer = useRef(0);

  const finish = () => {
    stopClock();
    setRunning(false);
    setClick(null);
    setResult(computeLatency(pairTaps(clicks.current, taps.current, BEAT_MS)));
  };

  const start = () => {
    clicks.current = [];
    taps.current = [];
    setResult(null);
    setRunning(true);
    void startClock({
      bpm: CALIBRATION_BPM,
      clicksPerBar: WARMUP_CLICKS,
      onClick: (index, perfTime) => {
        clicks.current[index] = perfTime;
        setClick(index);
        // Medio pulso después del último clic se cierra, para alcanzar a contar el último toque.
        if (index === CALIBRATION_CLICKS - 1) finishTimer.current = window.setTimeout(finish, BEAT_MS * 0.6);
      },
    });
  };

  const cancel = () => {
    window.clearTimeout(finishTimer.current);
    stopClock();
    setRunning(false);
    setClick(null);
  };

  const runningRef = useRef(running);
  runningRef.current = running;
  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        if (runningRef.current) taps.current.push(event.t);
      }),
    [],
  );
  useEffect(
    () => () => {
      window.clearTimeout(finishTimer.current);
      stopClock();
    },
    [],
  );

  const warmingUp = click !== null && click < WARMUP_CLICKS;

  return (
    <Card title="Calibración de latencia">
      <p className="text-sm text-texto-2">
        Entre que tocas una tecla y la app la recibe pasan unos milisegundos, y también entre que la app suena y tú la oyes. Para calificar
        bien el modo tiempo, la app mide esa diferencia: vas a oír {CALIBRATION_CLICKS} clics. Escucha los primeros {WARMUP_CLICKS} y desde el
        quinto toca cualquier tecla justo con cada clic.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        {running ? (
          <Button variant="secondary" onClick={cancel}>
            Cancelar
          </Button>
        ) : (
          <Button onClick={start}>{result ? 'Otra vez' : '▶ Empezar calibración'}</Button>
        )}
        {running && (
          <>
            <BeatLights perBar={4} click={click} countIn={warmingUp} />
            <span className="font-datos text-sm" aria-live="polite">
              {click === null ? 'Preparando…' : warmingUp ? <span className="text-tarde">Escucha… {click + 1}</span> : <span className="text-acento">¡Toca! {click + 1} de {CALIBRATION_CLICKS}</span>}
            </span>
          </>
        )}
      </div>

      {result && (
        <div className="mt-4 rounded-md border border-linea bg-fondo/40 p-4" role="status">
          {result.ok ? (
            <div className="flex flex-wrap items-center gap-4">
              <p>
                Tu latencia: <span className="texto-neon font-datos text-2xl">{result.latencyMs} ms</span>{' '}
                <span className="text-xs text-texto-2">(±{result.spreadMs} ms, {result.pairs} toques)</span>
              </p>
              <Button onClick={() => setLatencyMs(result.latencyMs)} disabled={result.latencyMs === latencyMs}>
                {result.latencyMs === latencyMs ? 'Guardada' : 'Guardar'}
              </Button>
            </div>
          ) : (
            <p className="text-tarde">{failureText(result)}</p>
          )}
        </div>
      )}

      <p className="mt-4 font-datos text-xs text-texto-2">
        Latencia guardada: <span className="text-texto">{latencyMs} ms</span>
        {latencyMs !== 0 && (
          <button type="button" className="ml-3 text-primario hover:underline" onClick={() => setLatencyMs(0)}>
            Volver a 0
          </button>
        )}
      </p>
    </Card>
  );
}
