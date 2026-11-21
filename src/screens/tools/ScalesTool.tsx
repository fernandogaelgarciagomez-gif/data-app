// Escalas y arpegios (docs/modulos/08-herramientas.md): eliges la escala y la mano, ves cada nota con su dedo
// y la practicas nota por nota, de subida y de bajada. La lógica está en src/tools/scales.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { setClickVolume, startClock, stopClock } from '../../audio/clock';
import { playNote } from '../../audio/output';
import { unlockAudio } from '../../audio/piano';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { windowsFor } from '../../practice/grader';
import { useSettingsStore } from '../../state/settingsStore';
import { readStored, writeStored } from '../../state/storage';
import { SCALES, createScaleRun, findScale, scaleNoteOn, scalePulse, scaleResult, scaleSequence, type ScaleHand, type ScaleKind } from '../../tools/scales';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';

type Group = 'escalas' | 'arpegios';
const GROUP_KINDS: Record<Group, ScaleKind[]> = { escalas: ['mayor', 'menor', 'menor-armonica'], arpegios: ['arpegio-mayor', 'arpegio-menor'] };
/** Tempos del metrónomo, una nota por pulso; 0 es sin metrónomo. */
const TEMPOS = [0, 60, 80, 100];

/** Lo que dura cada nota al escuchar la escala. */
const LISTEN_MS = 380;
const WRONG_FLASH_MS = 450;

const bestKey = (id: string, hand: ScaleHand) => `data.escalas.mejor.${id}.${hand}`;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function ScalesTool() {
  const naming = useSettingsStore((state) => state.naming);
  const [group, setGroup] = useState<Group>('escalas');
  const [scaleId, setScaleId] = useState(SCALES[0].id);
  const [hand, setHand] = useState<ScaleHand>('der');
  const scale = findScale(scaleId);
  const notes = useMemo(() => scaleSequence(scale, hand), [scale, hand]);
  const [run, setRun] = useState(() => createScaleRun(notes));
  const [flash, setFlash] = useState<number | null>(null);
  const [listening, setListening] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const [tempo, setTempo] = useState(0);
  // Un pulso del metrónomo que ya sonó, en el reloj de las notas tocadas; null si está apagado
  const beatAt = useRef<number | null>(null);
  const result = scaleResult(run);
  const best = Number(readStored(bestKey(scale.id, hand)) ?? 0);

  const stopListening = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    setListening((index) => {
      if (index !== null) playNote(notes[index].midi, 0, false);
      return null;
    });
  };

  // Otra escala u otra mano: se empieza de cero
  useEffect(() => {
    setRun(createScaleRun(notes));
    return stopListening;
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `stopListening` solo usa refs y las notas de ese momento
  }, [notes]);

  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        setRun((current) => {
          const next = scaleNoteOn(current, event.midi, event.t);
          if (next.wrong !== null && next.errors > current.errors) setFlash(event.midi);
          return next;
        });
      }),
    [],
  );

  // El metrónomo suena mientras esté elegido un tempo: una nota por pulso
  useEffect(() => {
    if (tempo === 0) return;
    let cancelled = false;
    setClickVolume(useSettingsStore.getState().metronome.volume);
    void startClock({ bpm: tempo, clicksPerBar: 4 }).then((clock) => {
      if (!cancelled && !clock.cancelled) beatAt.current = clock.startPerf;
    });
    return () => {
      cancelled = true;
      beatAt.current = null;
      stopClock();
    };
  }, [tempo]);

  // La tecla equivocada se marca un momento en el teclado
  useEffect(() => {
    if (flash === null) return;
    const timer = window.setTimeout(() => setFlash(null), WRONG_FLASH_MS);
    return () => window.clearTimeout(timer);
  }, [flash]);

  // El mejor tiempo solo cuenta si la escala salió limpia
  useEffect(() => {
    if (result?.clean && (best === 0 || result.ms < best)) writeStored(bestKey(scale.id, hand), String(Math.round(result.ms)));
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- solo al terminar, con el resultado de ese momento
  }, [run.finishedAt]);

  const listen = () => {
    stopListening();
    void unlockAudio().then(() => {
      notes.forEach((note, i) => {
        timers.current.push(
          window.setTimeout(() => {
            if (i > 0) playNote(notes[i - 1].midi, 0, false);
            playNote(note.midi, 76, true);
            setListening(i);
          }, i * LISTEN_MS),
        );
      });
      timers.current.push(window.setTimeout(stopListening, notes.length * LISTEN_MS));
    });
  };

  // Con metrónomo: cuántas notas cayeron con el pulso, descontando la latencia calibrada
  const pulse = useMemo(() => {
    if (run.finishedAt === null || tempo === 0 || beatAt.current === null) return null;
    const settings = useSettingsStore.getState();
    return scalePulse(
      run.times.map((t) => t - settings.latencyMs),
      beatAt.current,
      60000 / tempo,
      windowsFor(settings.level, tempo),
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- solo al terminar, con el metrónomo de ese momento
  }, [run.finishedAt]);

  const choices = SCALES.filter((item) => GROUP_KINDS[group].includes(item.kind));
  const current = listening ?? (result ? null : run.index);
  const expected = listening !== null ? [notes[listening].midi] : result ? [] : [notes[run.index].midi];

  return (
    <div className="space-y-3">
      <Card title="Escalas y arpegios">
        <div className="mb-5 flex flex-wrap items-end gap-4">
          <Toggle
            label="Qué practicar"
            value={group}
            onChange={(value) => {
              setGroup(value);
              setScaleId(SCALES.find((item) => GROUP_KINDS[value].includes(item.kind))!.id);
            }}
            options={[
              { value: 'escalas', text: 'Escalas' },
              { value: 'arpegios', text: 'Arpegios' },
            ]}
          />
          <label className="flex flex-col gap-1.5">
            <span className="etiqueta mb-1.5">Tonalidad</span>
            <select
              value={scaleId}
              onChange={(event) => setScaleId(event.target.value)}
              className="rounded-md border border-linea bg-fondo/40 px-3 py-2 text-sm text-texto"
            >
              {choices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <Toggle
            label="Mano"
            value={hand}
            onChange={setHand}
            options={[
              { value: 'der', text: 'Derecha' },
              { value: 'izq', text: 'Izquierda' },
            ]}
          />
          <Toggle label="Metrónomo" value={tempo} onChange={setTempo} options={TEMPOS.map((value) => ({ value, text: value === 0 ? 'Sin' : String(value) }))} />
          <Button variant="secondary" onClick={listening === null ? listen : stopListening}>
            {listening === null ? '▶ Escuchar' : '■ Detener'}
          </Button>
          <Button variant="secondary" onClick={() => setRun(createScaleRun(notes))} disabled={run.index === 0 && run.errors === 0}>
            Empezar de nuevo
          </Button>
        </div>

        <p className="mb-3 text-texto-2">
          Toca {scale.name} con la mano {hand === 'der' ? 'derecha' : 'izquierda'}: sube y baja, una nota a la vez. El número es el dedo (1 es el
          pulgar).{tempo > 0 && ' Con el metrónomo, toca una nota en cada pulso.'}
        </p>

        {/* data-sigue: la nota que toca ahora, para las pruebas de interfaz */}
        <ol className="flex flex-wrap gap-1.5" aria-label={`Notas de ${scale.name}`} data-sigue={result ? undefined : notes[run.index].midi}>
          {notes.map((note, i) => {
            const done = listening === null && i < run.index;
            const isCurrent = i === current;
            return (
              <li
                key={i}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex w-14 flex-col items-center rounded-md border px-1 py-1.5 transition ${
                  isCurrent
                    ? 'border-acento bg-acento/15 shadow-[0_0_12px_rgb(66_232_255/0.35)]'
                    : done
                      ? 'border-ok/60 bg-ok/10 text-ok'
                      : 'border-linea bg-fondo/40 text-texto-2'
                }`}
              >
                <span className="font-datos text-2xl leading-none text-texto">{note.finger}</span>
                <span className="mt-1 text-sm">{noteName(note.midi, naming, false)}</span>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 min-h-14" aria-live="polite">
          {!result && run.wrong !== null && (
            <p className="text-tarde">
              Esa fue {noteName(run.wrong, naming)}. Sigue {noteName(notes[run.index].midi, naming)}, con el dedo {notes[run.index].finger}.
            </p>
          )}
          {result && (
            <div className="space-y-1">
              <p className="font-titulo text-xl text-ok">
                {result.clean ? '¡Limpia!' : `Terminaste con ${result.errors} ${result.errors === 1 ? 'error' : 'errores'}.`} {Math.round(result.precision * 100)} % en{' '}
                {seconds(result.ms)}.
                {pulse && ` ${pulse.onTime} de ${pulse.total} notas con el pulso.`}
              </p>
              <p className="text-sm text-texto-2">
                {result.clean && (best === 0 || result.ms < best)
                  ? 'Es tu mejor tiempo limpio en esta computadora.'
                  : best > 0
                    ? `Tu mejor tiempo limpio: ${seconds(best)}.`
                    : 'Cuando salga sin errores, se guarda tu mejor tiempo.'}{' '}
                Primero parejo y sin errores; la velocidad llega sola.
              </p>
            </div>
          )}
        </div>
      </Card>
      <LiveKeyboard compact expected={expected} wrong={flash !== null ? [flash] : undefined} />
    </div>
  );
}
