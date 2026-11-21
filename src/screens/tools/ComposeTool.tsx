// Composición (docs/modulos/08-herramientas.md): tocar con el metrónomo, ver lo tocado en partitura,
// escucharlo, guardarlo en Mis canciones para corregirlo en el editor y exportarlo.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { atAudioTime, scheduleAt, setClickVolume, startClock, stopClock } from '../../audio/clock';
import { playNote } from '../../audio/output';
import { composedBars, composeModel, playedToBeats, type PlayedNote } from '../../compose/compose';
import { saveImported } from '../../import/library';
import type { RawNote } from '../../import/midi';
import { toMusicXml } from '../../import/model';
import { midiBus } from '../../midi/bus';
import { grantAchievement, useProgressStore } from '../../progress/progress';
import { addNote, type Chord } from '../../score/liveNotes';
import { LiveStaff } from '../../score/LiveStaff';
import { ScoreViewer, type ScoreViewerHandle } from '../../score/ScoreViewer';
import { useSettingsStore } from '../../state/settingsStore';
import { BeatLights } from '../../ui/BeatLights';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';
import { ExportButtons } from '../score/ExportButtons';
import { userMessage } from '../../errors';

/** Compases de conteo antes de grabar. */
const COUNT_IN_BARS = 1;
/** La grabación se detiene sola después de estos compases. */
const MAX_BARS = 120;
const TEMPO_MIN = 40;
const TEMPO_MAX = 200;

type Phase = 'idle' | 'count-in' | 'recording' | 'review';

const GRID_TEXT: Record<number, string> = {
  1: 'Lo más corto que se escribe es la negra: para melodías lentas.',
  0.5: 'Lo más corto que se escribe es la corchea: sirve para casi todo.',
  0.25: 'Lo más corto que se escribe es la semicorchea: para pasajes rápidos (hay que tocar muy a tiempo).',
};

const clampTempo = (value: number) => Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, Math.round(value)));
const noop = () => {};

export function ComposeTool() {
  const navigate = useNavigate();
  const author = useProgressStore((state) => state.profiles.find((profile) => profile.id === state.profileId)?.nombre ?? '');
  const [tempo, setTempo] = useState(80);
  const [beats, setBeats] = useState(4);
  const [grid, setGrid] = useState(0.5);
  const [clickOn, setClickOn] = useState(true);
  const [title, setTitle] = useState('Mi composición');
  const [phase, setPhase] = useState<Phase>('idle');
  const [click, setClick] = useState<number | null>(null);
  const [chords, setChords] = useState<Chord[]>([]);
  const [raw, setRaw] = useState<RawNote[] | null>(null);
  const [playing, setPlaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const viewer = useRef<ScoreViewerHandle>(null);
  const played = useRef<PlayedNote[]>([]);
  const open = useRef(new Map<number, PlayedNote>());
  const nextChordId = useRef(0);
  const recording = useRef<{ startPerf: number; bpm: number; latencyMs: number } | null>(null);
  const playRun = useRef(0);
  const sounding = useRef(new Set<number>());
  const frame = useRef(0);
  const latest = useRef({ phase, clickOn, beats });
  latest.current = { phase, clickOn, beats };

  // Lo que se toca durante el conteo y la grabación se apunta con su momento exacto
  useEffect(() => {
    const offOn = midiBus.on('noteOn', (event) => {
      const current = latest.current.phase;
      if (current !== 'count-in' && current !== 'recording') return;
      const previous = open.current.get(event.midi);
      if (previous) previous.off = event.t;
      const note: PlayedNote = { midi: event.midi, on: event.t, off: null };
      played.current.push(note);
      open.current.set(event.midi, note);
      setChords((list) => addNote(list, event.midi, event.t, nextChordId.current++));
    });
    const offOff = midiBus.on('noteOff', (event) => {
      const note = open.current.get(event.midi);
      if (!note) return;
      note.off = event.t;
      open.current.delete(event.midi);
    });
    return () => {
      offOn();
      offOff();
    };
  }, []);

  const releaseSounding = () => {
    for (const midi of sounding.current) playNote(midi, 0, false);
    sounding.current.clear();
  };

  const stopPlayback = () => {
    playRun.current++;
    cancelAnimationFrame(frame.current);
    stopClock();
    releaseSounding();
    setPlaying(false);
    setClick(null);
    viewer.current?.reset();
  };

  // Al salir de la pestaña se apaga todo
  useEffect(
    () => () => {
      playRun.current++;
      cancelAnimationFrame(frame.current);
      stopClock();
      for (const midi of sounding.current) playNote(midi, 0, false);
    },
    [],
  );

  const finishRecording = () => {
    stopClock();
    setClick(null);
    const clock = recording.current;
    recording.current = null;
    if (!clock) return;
    const notes = playedToBeats(played.current, { ...clock, stopPerf: performance.now() });
    open.current.clear();
    if (notes.length === 0) {
      setPhase('idle');
      setMessage('No se grabó ninguna nota. Empieza a tocar después de los clics del conteo.');
      return;
    }
    setRaw(notes);
    setPhase('review');
  };
  const finishRef = useRef(finishRecording);
  finishRef.current = finishRecording;

  const record = async () => {
    stopPlayback();
    setMessage(null);
    setRaw(null);
    setChords([]);
    played.current = [];
    open.current.clear();
    const settings = useSettingsStore.getState();
    setClickVolume(settings.metronome.volume);
    const perBar = beats;
    setPhase('count-in');
    const clock = await startClock({
      bpm: tempo,
      clicksPerBar: perBar,
      // El conteo siempre suena; después, solo si el metrónomo está encendido
      barMuted: (bar) => bar >= COUNT_IN_BARS && !latest.current.clickOn,
      onClick: (beat) => {
        setClick(beat);
        if (beat === COUNT_IN_BARS * perBar) setPhase('recording');
        if (beat >= (COUNT_IN_BARS + MAX_BARS) * perBar) finishRef.current();
      },
    });
    if (clock.cancelled) return;
    recording.current = {
      startPerf: clock.startPerf + COUNT_IN_BARS * perBar * (60000 / tempo),
      bpm: tempo,
      latencyMs: settings.latencyMs,
    };
  };

  // La partitura se rehace al cambiar el compás, la figura más corta o el tempo, sin volver a grabar
  const model = useMemo(() => (raw ? composeModel(raw, { title: 'Mi composición', tempo, beats, grid }) : null), [raw, tempo, beats, grid]);
  const previewXml = useMemo(() => (model ? toMusicXml(model) : ''), [model]);
  const finalTitle = title.trim() || 'Mi composición';
  const finalXml = useMemo(() => (model ? toMusicXml({ ...model, title: finalTitle, composer: author }) : ''), [model, finalTitle, author]);
  const empty = model !== null && model.right.length === 0 && model.left.length === 0;

  const play = async () => {
    if (!model) return;
    stopPlayback();
    const run = playRun.current;
    setClickVolume(useSettingsStore.getState().metronome.volume);
    const clock = await startClock({ bpm: model.tempo, clicksPerBar: model.beats, muted: !clickOn, onClick: setClick });
    if (clock.cancelled || run !== playRun.current) return;
    setPlaying(true);
    const secondsPerBeat = 60 / model.tempo;
    let end = 0;
    for (const event of [...model.right, ...model.left]) {
      end = Math.max(end, event.start + event.duration);
      for (const midi of event.midis) {
        scheduleAt(event.start * secondsPerBeat, (time) =>
          atAudioTime(time, () => {
            if (run !== playRun.current) return;
            sounding.current.add(midi);
            playNote(midi, 80, true);
          }),
        );
        scheduleAt(Math.max(event.start * secondsPerBeat, (event.start + event.duration) * secondsPerBeat - 0.03), (time) =>
          atAudioTime(time, () => {
            if (run !== playRun.current) return;
            sounding.current.delete(midi);
            playNote(midi, 0, false);
          }),
        );
      }
    }
    scheduleAt(end * secondsPerBeat + 0.3, (time) => atAudioTime(time, () => run === playRun.current && stopPlayback()));
    const follow = () => {
      if (run !== playRun.current) return;
      const beat = (performance.now() - clock.startPerf) / (secondsPerBeat * 1000);
      viewer.current?.seek(Math.max(0, beat + 0.05));
      frame.current = requestAnimationFrame(follow);
    };
    frame.current = requestAnimationFrame(follow);
  };

  const save = async (then: 'editar' | 'practicar') => {
    if (!model || empty) return;
    stopPlayback();
    setSaving(true);
    try {
      const id = await saveImported(finalXml, 'composicion', finalTitle);
      navigate(then === 'editar' ? `/partituras/mias/${id}/editar` : `/partituras/mias/${id}`);
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo guardar la composición.'));
      setSaving(false);
    }
  };

  const busy = phase === 'count-in' || phase === 'recording';
  const bar = click === null ? 0 : Math.floor(click / beats) - COUNT_IN_BARS + 1;

  return (
    <div className="space-y-4">
      <Card title="Grabar mi canción">
        <p className="text-texto-2">
          Toca con el metrónomo y Bit escribe tu música en la partitura. Después la puedes escuchar, corregir nota por nota en el editor y exportar.
        </p>

        <div className="mt-5 flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="etiqueta">Tempo</span>
            <span className="flex items-center gap-2 text-sm">
              <input
                type="number"
                min={TEMPO_MIN}
                max={TEMPO_MAX}
                value={tempo}
                disabled={busy}
                onChange={(event) => setTempo(clampTempo(Number(event.target.value) || tempo))}
                className="w-20 rounded border border-linea bg-fondo/60 px-2 py-1.5 font-datos"
              />
              BPM
            </span>
          </label>
          <Toggle
            label="Compás"
            value={beats}
            onChange={(value) => !busy && setBeats(value)}
            options={[
              { value: 2, text: '2/4' },
              { value: 3, text: '3/4' },
              { value: 4, text: '4/4' },
            ]}
          />
          <Toggle
            label="Figura más corta"
            value={grid}
            onChange={setGrid}
            options={[
              { value: 1, text: 'Negra' },
              { value: 0.5, text: 'Corchea' },
              { value: 0.25, text: 'Semicorchea' },
            ]}
          />
          <Toggle
            label="Metrónomo"
            value={clickOn ? 'si' : 'no'}
            onChange={(value) => setClickOn(value === 'si')}
            options={[
              { value: 'si', text: 'Encendido' },
              { value: 'no', text: 'Solo el conteo' },
            ]}
          />
        </div>
        <p className="mt-3 text-sm text-texto-2">{GRID_TEXT[grid]}</p>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          {busy ? (
            <Button onClick={finishRecording}>■ Detener</Button>
          ) : (
            <Button onClick={() => void record()} disabled={saving}>
              ● {raw ? 'Grabar otra vez' : 'Grabar'}
            </Button>
          )}
          <BeatLights perBar={beats} click={busy || playing ? click : null} countIn={phase === 'count-in'} />
          <p className="font-datos text-sm" aria-live="polite">
            {phase === 'count-in' && <span className="text-tarde">Cuenta {COUNT_IN_BARS === 1 ? 'un compás' : `${COUNT_IN_BARS} compases`} y empieza…</span>}
            {phase === 'recording' && (
              <span className="text-error">● Grabando · compás {Math.max(1, bar)}</span>
            )}
          </p>
        </div>
        {raw && !busy && <p className="mt-2 text-sm text-texto-2">Si grabas otra vez, se reemplaza lo que tienes sin guardar.</p>}
        {message && <p className="mt-3 text-tarde">{message}</p>}

        {busy && (
          <div className="mt-5">
            <LiveStaff chords={chords} />
          </div>
        )}
      </Card>

      {phase === 'review' && model && (
        <Card title="Tu composición">
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex min-w-60 flex-1 flex-col gap-1.5">
              <span className="etiqueta">Título</span>
              <input
                value={title}
                maxLength={80}
                onChange={(event) => setTitle(event.target.value)}
                className="rounded border border-linea bg-fondo/60 px-3 py-1.5 font-titulo"
              />
            </label>
            <Button variant="secondary" onClick={() => (playing ? stopPlayback() : void play())} disabled={empty} data-sonido="no">
              {playing ? '■ Parar' : '▶ Escuchar'}
            </Button>
          </div>
          <p className="mt-3 font-datos text-sm text-texto-2">
            {composedBars(model)} {composedBars(model) === 1 ? 'compás' : 'compases'} de {model.beats}/4 · {model.tempo} BPM
            {model.right.length > 0 && model.left.length > 0 ? ' · dos manos' : ''}
          </p>

          {empty ? (
            <p className="mt-4 text-tarde">Las notas quedaron fuera de la partitura. Graba otra vez.</p>
          ) : (
            <div className="mt-4 max-h-[26rem] overflow-y-auto rounded-md border border-linea/60 bg-fondo/40 p-2">
              <ScoreViewer ref={viewer} source={previewXml} onCursorChange={noop} />
            </div>
          )}
          <p className="mt-2 text-sm text-texto-2">
            Si una nota quedó mal, cámbiale la figura más corta o el compás arriba; para arreglar notas sueltas, guárdala y ábrela en el editor.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => void save('editar')} disabled={saving || empty}>
              {saving ? 'Guardando…' : 'Guardar y corregir en el editor →'}
            </Button>
            <Button variant="secondary" onClick={() => void save('practicar')} disabled={saving || empty}>
              Guardar y practicar
            </Button>
          </div>

          {!empty && (
            <div className="mt-5 border-t border-linea/60 pt-4">
              <p className="etiqueta mb-2">Exportar</p>
              <ExportButtons xml={finalXml} title={finalTitle} composer={author} onExport={() => void grantAchievement('compositor')} />
            </div>
          )}
        </Card>
      )}

      <LiveKeyboard compact />
    </div>
  );
}
