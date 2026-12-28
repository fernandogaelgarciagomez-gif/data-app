import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { playNote } from '../../audio/output';
import { unlockAudio } from '../../audio/piano';
import { changedPassage, copyMeasure, findDoubts, sameMeasures, type Doubt, type Passage } from '../../import/assist';
import {
  eventsInMeasure,
  insertAfter,
  insertInMeasure,
  measureCount,
  measureLength,
  moveTo,
  remove,
  replaceNotes,
  roomFor,
  selectedMidis,
  setDuration,
  switchHand,
  transpose,
  type Edited,
  type Hand,
  type Selection,
} from '../../import/edit';
import { scoreInfo } from '../../import/explain';
import { getImported, updateImported } from '../../import/library';
import { GRID, modelFromParsed, toMusicXml, type ScoreModel } from '../../import/model';
import { midiBus } from '../../midi/bus';
import { KEYBOARD_RANGES, noteName } from '../../music/notes';
import { playTake } from '../../practice/playback';
import { toastError, useProgressStore } from '../../progress/progress';
import { ScoreViewer, type ScoreViewerHandle } from '../../score/ScoreViewer';
import { parseScore } from '../../score/timeline';
import { PRACTICE_ZOOM, useSettingsStore, type PracticeView } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { contains, rangeAround, wholeKeyboard } from '../../ui/keyboardRange';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Notice } from '../../ui/Notice';
import { Toggle } from '../../ui/Toggle';
import { usePhoneWidth } from '../../ui/usePhone';
import { EditCascade, noteKey } from './EditCascade';
import { HelpStrip } from './HelpStrip';

const DURATIONS = [
  { beats: 0.25, text: 'Semicorchea', key: '1' },
  { beats: 0.5, text: 'Corchea', key: '2' },
  { beats: 0.75, text: 'Corchea con puntillo', key: '' },
  { beats: 1, text: 'Negra', key: '3' },
  { beats: 1.5, text: 'Negra con puntillo', key: '' },
  { beats: 2, text: 'Blanca', key: '4' },
  { beats: 3, text: 'Blanca con puntillo', key: '' },
  { beats: 4, text: 'Redonda', key: '5' },
];
const CHORD_WINDOW_MS = 60;
const HEAR_MS = 350;
const HISTORY = 100;
/** El silencio que deja `playTake` antes de la primera nota. */
const PLAY_LEAD_MS = 150;

export type ReviewState = { pdfUrl?: string; confianza?: number[]; /** Con qué vista abre. */ vista?: PracticeView };

/** El compás que se está corrigiendo y los que eran iguales, para ofrecer el mismo cambio. */
type Repeated = { passage: Passage; places: number[] };

/** Editor de corrección (docs/modulos/06-importar.md): revisar y arreglar una partitura importada. */
export function EditorScreen() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const review = (useLocation().state ?? {}) as ReviewState;
  const profileId = useProgressStore((state) => state.profileId);
  const naming = useSettingsStore((state) => state.naming);
  const practiceView = useSettingsStore((state) => state.practiceView);
  const zoom = useSettingsStore((state) => state.practiceZoom);
  const setZoom = useSettingsStore((state) => state.setPracticeZoom);
  const size = useSettingsStore((state) => state.keyboardSize);
  const phoneWidth = usePhoneWidth();
  const [view, setView] = useState<PracticeView>(review.vista ?? (review.pdfUrl ? 'score' : practiceView));
  const [model, setModel] = useState<ScoreModel | null>(null);
  // Como llegó: de aquí salen el teclado y la escala, para que no cambien mientras se corrige
  const [original, setOriginal] = useState<ScoreModel | null>(null);
  const [past, setPast] = useState<ScoreModel[]>([]);
  const [future, setFuture] = useState<ScoreModel[]>([]);
  const [missing, setMissing] = useState(false);
  const [measure, setMeasure] = useState(1);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [listening, setListening] = useState(false);
  const [saved, setSaved] = useState<ScoreModel | null>(null);
  const [saving, setSaving] = useState(false);
  const [repeated, setRepeated] = useState<Repeated | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const [doubtAt, setDoubtAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Las composiciones nacen sin matices ni letra: no hace falta el aviso de lo que se pierde al guardar
  const [composition, setComposition] = useState(false);
  const typing = useRef<string | null>(null);
  const keyboard = useRef<HTMLDivElement>(null);
  const viewer = useRef<ScoreViewerHandle>(null);
  const position = useRef(0);
  const goTo = useRef<((beat: number) => void) | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (profileId === null) return;
    getImported(Number(id)).then((score) => {
      if (!score) return setMissing(true);
      setComposition(score.origen === 'composicion');
      const info = scoreInfo(score.musicxml);
      const loaded = modelFromParsed(parseScore(score.musicxml), { title: score.titulo, composer: score.autor, tempo: score.tempo, fifths: info.fifths });
      setModel(loaded);
      setOriginal(loaded);
      setSaved(loaded);
    }, () => setMissing(true));
  }, [id, profileId]);

  /** `field`: al escribir el título o el tempo, todas las letras se deshacen juntas. */
  const change = (next: ScoreModel, nextSelection: Selection | null = selection, field: string | null = null) => {
    if (!model || next === model) return;
    stop.current?.();
    if (field === null || typing.current !== field) setPast([...past.slice(1 - HISTORY), model]);
    typing.current = field;
    setFuture([]);
    setModel(next);
    setSelection(nextSelection);
    setNotice(null);
    const passage = changedPassage(model, next);
    if (!passage) return setRepeated(null);
    // Varios arreglos en el mismo compás cuentan como uno: se comparan con cómo estaba al principio
    const same = repeated?.passage.hand === passage.hand && repeated.passage.measure === passage.measure;
    const places = same ? repeated.places : sameMeasures(model, passage);
    const equal = new Set(sameMeasures(next, passage));
    setRepeated({ passage, places: places.every((place) => equal.has(place)) ? [] : places });
  };
  /** Un cambio que pudo no caber: si no cambió nada, dice por qué. */
  const attempt = (edited: Edited, reason: string) => {
    if (edited.model === model) setNotice(reason);
    else change(edited.model, edited.selection);
  };

  const travel = (from: ScoreModel[], back: boolean) => {
    const target = from.at(-1);
    if (!model || !target) return;
    stop.current?.();
    (back ? setPast : setFuture)(from.slice(0, -1));
    (back ? setFuture : setPast)((list) => [...list, model]);
    typing.current = null;
    setModel(target);
    setSelection(null);
    setRepeated(null);
    setNotice(null);
  };
  const undo = () => travel(past, true);
  const redo = () => travel(future, false);

  // "Tocar para reemplazar": las teclas que llegan juntas (acorde) reemplazan la nota elegida
  const replaceWith = (midis: number[]) => {
    if (!listening || !model || !selection) return;
    const next = replaceNotes(model, selection, midis);
    change(next.model, next.selection);
  };
  const latest = useRef(replaceWith);
  latest.current = replaceWith;
  useEffect(() => {
    let pending: number[] = [];
    let timer = 0;
    const off = midiBus.on('noteOn', (event) => {
      pending.push(event.midi);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        latest.current(pending);
        pending = [];
      }, CHORD_WINDOW_MS);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);

  const hear = (midis: number[]) => {
    if (playing) return;
    void unlockAudio().then(() => {
      for (const midi of midis) playNote(midi, 72, true);
      window.setTimeout(() => midis.forEach((midi) => playNote(midi, 0, false)), HEAR_MS);
    });
  };

  const xml = useMemo(() => (model ? toMusicXml(model) : ''), [model]);
  const doubts = useMemo(() => (model ? findDoubts(model).filter((doubt) => !kept.has(doubt.id)) : []), [model, kept]);
  const doubtful = useMemo(() => new Set(doubts.flatMap((doubt) => (doubt.note ? [noteKey(doubt.hand, doubt.note.start, doubt.note.midi)] : []))), [doubts]);
  const range = useMemo(() => {
    const midis = original ? [...original.right, ...original.left].flatMap((event) => event.midis) : [];
    // Una nota leída en otra octava puede quedar fuera del teclado: para corregirla hay que verla
    const needed = contains(KEYBOARD_RANGES[size], midis) ? size : 88;
    return wholeKeyboard(needed, phoneWidth) ?? rangeAround(needed, phoneWidth ?? 0, midis);
  }, [original, size, phoneWidth]);
  const shortest = useMemo(() => (original ? Math.max(GRID, Math.min(1, ...[...original.right, ...original.left].map((event) => event.duration))) : 1), [original]);
  const length = model ? measureLength(model) : 4;
  const count = model ? measureCount(model) : 1;
  const selected = model && selection ? model[selection.hand][selection.index] : undefined;
  const dirty = model !== saved;

  const select = (next: Selection, show = false) => {
    if (!model) return;
    const event = model[next.hand][next.index];
    if (!event) return;
    setSelection(next);
    setNotice(null);
    setMeasure(Math.floor(event.start / length + 1e-6) + 1);
    if (show) goTo.current?.(Math.max(0, event.start - 1));
    viewer.current?.seek(event.start);
    hear(selectedMidis(model, next));
  };

  const goToMeasure = (number: number) => {
    setMeasure(number);
    setSelection(null);
    goTo.current?.((number - 1) * length);
    viewer.current?.seek((number - 1) * length);
  };

  const showDoubt = (at: number) => {
    const doubt = doubts[at];
    if (!doubt || !model) return;
    setDoubtAt(at);
    const index = doubt.note ? model[doubt.hand].findIndex((event) => Math.abs(event.start - doubt.note!.start) < 1e-3) : -1;
    if (doubt.note && index >= 0) select({ hand: doubt.hand, index, midi: doubt.note.midi }, true);
    else goToMeasure(doubt.measure);
  };
  const fixDoubt = (doubt: Doubt) => {
    if (doubt.fix) change(doubt.fix.model, null);
    goTo.current?.((doubt.measure - 1) * length);
  };

  // Escuchar desde donde se está viendo; la vista sigue a la música
  const play = () => {
    if (!model) return;
    if (playing) return stop.current?.();
    const from = view === 'cascade' ? Math.floor(position.current / GRID + 1e-6) * GRID : (measure - 1) * length;
    const beatMs = 60000 / model.tempo;
    const take = [...model.right, ...model.left]
      .filter((event) => event.start >= from - 1e-6)
      .flatMap((event) => event.midis.map((midi) => ({ midi, startMs: event.start * beatMs, durationMs: Math.max(60, event.duration * beatMs - 30), velocity: 76 })));
    if (take.length === 0) return setNotice('De aquí en adelante no hay notas. Regresa al principio para escucharla.');
    setPlaying(true);
    let frame = 0;
    let silence: (() => void) | null = null;
    let ended = false;
    const end = () => {
      ended = true;
      cancelAnimationFrame(frame);
      silence?.();
      stop.current = null;
      setPlaying(false);
    };
    stop.current = end;
    void unlockAudio().then(() => {
      if (ended) return;
      const first = Math.min(...take.map((note) => note.startMs));
      const startedAt = performance.now() + PLAY_LEAD_MS;
      silence = playTake(take, (midi, velocity, on) => playNote(midi, velocity, on), end);
      const follow = () => {
        const beat = Math.max(0, (first + performance.now() - startedAt) / beatMs);
        goTo.current?.(beat);
        viewer.current?.seek(beat);
        frame = requestAnimationFrame(follow);
      };
      frame = requestAnimationFrame(follow);
    });
  };
  useEffect(() => () => stop.current?.(), []);

  const pitch = (semitones: number) => {
    if (!model || !selection) return;
    const edited = transpose(model, selection, semitones);
    attempt(edited, 'Ya no hay más teclas hacia ese lado.');
    if (edited.model !== model) hear(selectedMidis(edited.model, edited.selection));
  };
  const lengthen = (beats: number) => {
    if (!model || !selection || !selected) return;
    const next = setDuration(model, selection, beats);
    if (next !== model) change(next);
    if (beats > roomFor(model, selection) + 1e-6) setNotice('Llega hasta la nota que sigue. Para alargarla más, mueve o borra la siguiente.');
  };

  // Atajos: en la partitura ↑ y ↓ cambian la nota; en las notas que caen, ← → la nota y ↑ ↓ el tiempo. Supr borra, 1–5 la duración
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
      if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) {
        event.preventDefault();
        if (event.key.toLowerCase() === 'y' || event.shiftKey) redo();
        else undo();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || !model || !selection || !selected) return;
      const duration = DURATIONS.find((item) => item.key && item.key === event.key);
      const [up, down] = view === 'cascade' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowUp', 'ArrowDown'];
      if (event.key === up || event.key === down) {
        event.preventDefault();
        pitch((event.key === up ? 1 : -1) * (event.shiftKey ? 12 : 1));
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        attempt(moveTo(model, selection, selected.start + (event.key === 'ArrowUp' ? GRID : -GRID)), 'Ya está al principio.');
      } else if (event.key === 'Delete' || event.key === 'Backspace') change(remove(model, selection), null);
      else if (duration) lengthen(duration.beats);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // usa los valores del render actual

  if (missing) {
    return (
      <Notice title="No encontramos esa partitura." back={{ to: '/partituras', label: 'Volver a Canciones' }} />
    );
  }
  if (!model) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;

  const save = async () => {
    setSaving(true);
    try {
      await updateImported(Number(id), { musicxml: xml, titulo: model.title, tempo: model.tempo, editada: true });
    } catch (error) {
      // Los cambios siguen en pantalla para volver a intentarlo
      toastError('No se pudieron guardar los cambios. Inténtalo otra vez.')(error);
      return;
    } finally {
      setSaving(false);
    }
    setSaved(model);
    navigate(`/partituras/mias/${id}`);
  };

  const confidence = review.confianza;
  const chip = (hand: Hand, index: number) => {
    const event = model[hand][index];
    const active = selection?.hand === hand && selection.index === index;
    const doubt = event.midis.some((midi) => doubtful.has(noteKey(hand, event.start, midi)));
    const figure = DURATIONS.find((item) => Math.abs(item.beats - event.duration) < 1e-9)?.text ?? `${Math.round(event.duration * 100) / 100} tiempos`;
    return (
      <button
        key={`${hand}-${index}`}
        type="button"
        data-sonido="no"
        onClick={() => select({ hand, index })}
        className={`rounded border px-2 py-1 text-left font-datos text-sm transition ${
          active ? 'border-acento bg-acento/15 text-acento' : doubt ? 'border-dashed border-tarde hover:border-primario' : 'border-linea hover:border-primario'
        }`}
      >
        {event.midis.map((midi) => noteName(midi, naming)).join('+')}
        <span className="block text-sm text-texto-2">{figure}</span>
      </button>
    );
  };

  const tool = 'px-3! py-1.5! shrink-0 whitespace-nowrap';
  // En un celular los botones van en un solo renglón que se desliza: si no, dejan sin lugar a las notas
  const row = 'flex flex-wrap items-center gap-2 celular:flex-nowrap celular:overflow-x-auto celular:[scrollbar-width:none]';
  const cascade = view === 'cascade';
  const tools = selected && selection && (
    <div className={`${row} min-w-0`} role="group" aria-label="Nota elegida">
      <span className="font-datos text-acento">
        {selectedMidis(model, selection)
          .map((midi) => noteName(midi, naming))
          .join('+')}
      </span>
      <Button variant="secondary" className={tool} onClick={() => pitch(1)} aria-label="Medio tono arriba" title={cascade ? 'Flecha derecha' : 'Flecha arriba'}>
        ↑
      </Button>
      <Button variant="secondary" className={tool} onClick={() => pitch(-1)} aria-label="Medio tono abajo" title={cascade ? 'Flecha izquierda' : 'Flecha abajo'}>
        ↓
      </Button>
      <Button variant="secondary" className={tool} onClick={() => pitch(12)} title="Mayús + flecha">
        +8va
      </Button>
      <Button variant="secondary" className={tool} onClick={() => pitch(-12)}>
        −8va
      </Button>
      <select
        value={DURATIONS.some((item) => item.beats === selected.duration) ? selected.duration : ''}
        onChange={(event) => lengthen(Number(event.target.value))}
        className="rounded-md border border-linea bg-superficie-2 px-2 py-1.5 text-sm"
        aria-label="Duración"
      >
        {/* Ligada o de tresillo: no es una sola figura */}
        {!DURATIONS.some((item) => item.beats === selected.duration) && <option value="">{Math.round(selected.duration * 100) / 100} tiempos</option>}
        {DURATIONS.map((item) => (
          <option key={item.beats} value={item.beats}>
            {item.text}
            {item.key ? ` (${item.key})` : ''}
          </option>
        ))}
      </select>
      <Button variant={listening ? 'primary' : 'secondary'} className={tool} onClick={() => setListening(!listening)} aria-pressed={listening}>
        {listening ? '🎹 Toca la nota correcta…' : '🎹 Tocar para reemplazar'}
      </Button>
      <Button variant="secondary" className={tool} onClick={() => attempt(insertAfter(model, selection), 'Esa nota es muy corta para partirla en dos.')}>
        + después
      </Button>
      <Button
        variant="secondary"
        className={tool}
        onClick={() => {
          const moved = switchHand(model, selection);
          change(moved.model, moved.selection);
        }}
      >
        Otra mano
      </Button>
      <Button variant="secondary" className={`${tool} text-error!`} onClick={() => change(remove(model, selection), null)} title="Supr">
        Borrar
      </Button>
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex shrink-0 flex-col gap-2 acostado:flex-row acostado:items-center">
      <header className="flex items-center gap-3 celular:gap-2">
        <Link to={`/partituras/mias/${id}`} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
          ←<span className="celular:sr-only"> Partitura</span>
        </Link>
        <input
          value={model.title}
          onChange={(event) => change({ ...model, title: event.target.value }, selection, 'titulo')}
          className="min-w-0 flex-1 rounded-md border border-linea bg-superficie-2 px-3 py-1.5 font-titulo text-lg acostado:hidden"
          aria-label="Título"
        />
        <label className="flex items-center gap-2 text-sm acostado:hidden">
          <span className="etiqueta">BPM</span>
          <input
            type="number"
            min={30}
            max={240}
            value={model.tempo}
            onChange={(event) => change({ ...model, tempo: Math.max(30, Math.min(240, Number(event.target.value) || 80)) }, selection, 'tempo')}
            className="w-20 celular:w-16 rounded-md border border-linea bg-superficie-2 px-2 py-1.5"
          />
        </label>
        <Button onClick={() => void save()} disabled={!dirty || saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
      </header>

      <div className={`${row} min-w-0`}>
        <Toggle
          bare
          label="Vista"
          value={view}
          options={[
            { value: 'score' as PracticeView, text: 'Partitura' },
            { value: 'cascade' as PracticeView, text: 'Notas que caen' },
          ]}
          onChange={(value) => {
            stop.current?.();
            position.current = (measure - 1) * length;
            setView(value);
          }}
        />
        <Button variant="secondary" className={tool} onClick={play} aria-pressed={playing} data-sonido="no">
          {playing ? '■ Detener' : '▶ Escuchar'}
        </Button>
        <Button variant="secondary" className={tool} onClick={undo} disabled={past.length === 0} title="Ctrl + Z">
          ↶ Deshacer
        </Button>
        <Button variant="secondary" className={tool} onClick={redo} disabled={future.length === 0} title="Ctrl + Y">
          ↷ Rehacer
        </Button>
        {cascade && (
          <>
            <label className="flex shrink-0 items-center gap-2 text-sm">
              <span className="etiqueta whitespace-nowrap">Compás</span>
              <select value={measure} onChange={(event) => goToMeasure(Number(event.target.value))} className="rounded-md border border-linea bg-superficie-2 px-2 py-1.5">
                {Array.from({ length: count }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="secondary" className={tool} onClick={() => setZoom(zoom - PRACTICE_ZOOM.step)} disabled={zoom <= PRACTICE_ZOOM.min} aria-label="Notas más chicas">
              −
            </Button>
            <Button variant="secondary" className={tool} onClick={() => setZoom(zoom + PRACTICE_ZOOM.step)} disabled={zoom >= PRACTICE_ZOOM.max} aria-label="Notas más grandes">
              +
            </Button>
          </>
        )}
      </div>
      </div>

      <HelpStrip
        places={repeated?.places ?? []}
        onCopy={() => {
          if (repeated) change(copyMeasure(model, repeated.passage, repeated.places), selection);
        }}
        onSkipCopy={() => {
          if (!repeated) return;
          // Quiso que este compás fuera distinto: ya no es una duda
          const { hand, measure: at } = repeated.passage;
          setKept(new Set([...kept, ...doubts.filter((doubt) => doubt.kind === 'distinta' && doubt.hand === hand && doubt.measure === at).map((doubt) => doubt.id)]));
          setRepeated({ ...repeated, places: [] });
        }}
        notice={notice}
        doubts={doubts}
        position={doubtAt}
        naming={naming}
        onShow={showDoubt}
        onFix={fixDoubt}
        onKeep={(doubt) => setKept(new Set([...kept, doubt.id]))}
      />

      {cascade ? (
        <>
          <div className="flex min-h-10 shrink-0 items-center">
            {tools ?? <p className="text-sm text-texto-2">Arrastra una nota a los lados para cambiarla, arriba o abajo para moverla, y su orilla de arriba para alargarla. Toca un hueco para agregar una.</p>}
          </div>
          <div className="flex min-h-0 flex-1 flex-col">
            <section className="tarjeta min-h-24 flex-1">
              <div className="tarjeta-cuerpo">
                <EditCascade
                  model={model}
                  selection={selection}
                  doubtful={doubtful}
                  shortest={shortest}
                  keyboard={keyboard}
                  range={range}
                  position={position}
                  goTo={goTo}
                  onSelect={select}
                  onEdit={(edited) => change(edited.model, edited.selection)}
                  onHear={(midi) => hear([midi])}
                />
              </div>
            </section>
            <div ref={keyboard} className="shrink-0">
              <LiveKeyboard compact range={range} beams={false} expected={selected && selection ? selectedMidis(model, selection) : []} />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className={`grid min-h-40 flex-1 gap-3 ${review.pdfUrl ? 'lg:grid-cols-2' : ''}`}>
            {review.pdfUrl && (
              <section className="tarjeta min-h-40">
                <div className="tarjeta-cuerpo">
                  <iframe src={review.pdfUrl} title="PDF original" className="absolute inset-0 size-full rounded" />
                </div>
              </section>
            )}
            <section className="tarjeta min-h-40">
              <div className="tarjeta-cuerpo">
                <div className="absolute inset-0 overflow-y-auto bg-fondo/30 px-4 py-2">
                  {/* Con cada cambio la partitura se vuelve a dibujar: se regresa a donde se estaba corrigiendo */}
                  <ScoreViewer
                    ref={viewer}
                    source={xml}
                    onCursorChange={(cursor) => {
                      const target = selected?.start ?? (measure - 1) * length;
                      if (cursor.atStart && target > 0 && !playing) viewer.current?.seek(target);
                    }}
                  />
                </div>
              </div>
            </section>
          </div>

          <section className="tarjeta">
            <div className="tarjeta-cuerpo space-y-3 px-4 py-3">
              <div className="flex max-h-20 flex-wrap items-center gap-1 overflow-y-auto">
                <span className="etiqueta mr-2">Compás</span>
                {Array.from({ length: count }, (_, i) => i + 1).map((number) => {
                  const low = (confidence && (confidence[number - 1] ?? 1) < 0.7) || doubts.some((doubt) => doubt.measure === number);
                  return (
                    <button
                      key={number}
                      type="button"
                      onClick={() => goToMeasure(number)}
                      title={low ? 'Hay algo por revisar en este compás' : undefined}
                      className={`size-7 rounded font-datos text-sm ${
                        number === measure ? 'bg-primario text-fondo' : low ? 'border border-tarde text-tarde' : 'border border-linea hover:border-primario'
                      }`}
                    >
                      {number}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
              {(['right', 'left'] as Hand[]).map((hand) => (
                <div key={hand} className="flex flex-wrap items-center gap-1.5">
                  <span className="etiqueta w-28">{hand === 'right' ? 'Mano derecha' : 'Mano izquierda'}</span>
                  {eventsInMeasure(model, hand, measure).map((index) => chip(hand, index))}
                  <button
                    type="button"
                    onClick={() => attempt(insertInMeasure(model, hand, measure, hand === 'right' ? 60 : 48), 'Este compás ya está lleno. Acorta o borra una nota para hacer lugar.')}
                    className="rounded border border-dashed border-linea px-2 py-1 text-sm text-texto-2 hover:border-primario hover:text-primario"
                  >
                    + nota
                  </button>
                </div>
              ))}
              </div>

              {tools && <div className="border-t border-linea/60 pt-3">{tools}</div>}
            </div>
          </section>

          <LiveKeyboard compact beams={false} expected={selected?.midis ?? []} />
        </>
      )}
      {!composition && (
        <p className="text-sm text-texto-2 celular:hidden">Al guardar, la partitura se vuelve a escribir solo con notas y ritmos: se pierden ligaduras de expresión, matices y letra.</p>
      )}
    </div>
  );
}
