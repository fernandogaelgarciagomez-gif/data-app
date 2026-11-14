import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  eventsInMeasure,
  insertAfter,
  insertInMeasure,
  measureCount,
  remove,
  replaceNotes,
  setDuration,
  switchHand,
  transpose,
  type Hand,
  type Selection,
} from '../../import/edit';
import { scoreInfo } from '../../import/explain';
import { getImported, updateImported } from '../../import/library';
import { modelFromParsed, toMusicXml, type ScoreModel } from '../../import/model';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { toastError, useProgressStore } from '../../progress/progress';
import { ScoreViewer } from '../../score/ScoreViewer';
import { parseScore } from '../../score/timeline';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Notice } from '../../ui/Notice';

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

export type ReviewState = { pdfUrl?: string; confianza?: number[] };

/** Editor de corrección (docs/modulos/06-importar.md): revisar y arreglar una partitura importada. */
export function EditorScreen() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const review = (useLocation().state ?? {}) as ReviewState;
  const profileId = useProgressStore((state) => state.profileId);
  const naming = useSettingsStore((state) => state.naming);
  const [model, setModel] = useState<ScoreModel | null>(null);
  const [missing, setMissing] = useState(false);
  const [measure, setMeasure] = useState(1);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [listening, setListening] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  // Las composiciones nacen sin matices ni letra: no hace falta el aviso de lo que se pierde al guardar
  const [composition, setComposition] = useState(false);
  const latest = useRef({ model, selection, listening });
  latest.current = { model, selection, listening };

  useEffect(() => {
    if (profileId === null) return;
    getImported(Number(id)).then((score) => {
      if (!score) return setMissing(true);
      setComposition(score.origen === 'composicion');
      const info = scoreInfo(score.musicxml);
      setModel(modelFromParsed(parseScore(score.musicxml), { title: score.titulo, composer: score.autor, tempo: score.tempo, fifths: info.fifths }));
    }, () => setMissing(true));
  }, [id, profileId]);

  const change = (next: ScoreModel, nextSelection: Selection | null = selection) => {
    setModel(next);
    setSelection(nextSelection);
    setDirty(true);
  };

  // "Tocar para reemplazar": las teclas que llegan juntas (acorde) reemplazan la nota elegida
  useEffect(() => {
    let pending: number[] = [];
    let timer = 0;
    const off = midiBus.on('noteOn', (event) => {
      const { model: current, selection: chosen, listening: active } = latest.current;
      if (!active || !current || !chosen) return;
      pending.push(event.midi);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const next = replaceNotes(current, chosen, pending);
        pending = [];
        setModel(next);
        setDirty(true);
      }, CHORD_WINDOW_MS);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);

  const xml = useMemo(() => (model ? toMusicXml(model) : ''), [model]);
  const count = model ? measureCount(model) : 1;
  const selected = model && selection ? model[selection.hand][selection.index] : undefined;

  // Atajos: flechas cambian la altura, Supr borra, 1–5 cambian la duración
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
      const { model: current, selection: chosen } = latest.current;
      if (!current || !chosen) return;
      const duration = DURATIONS.find((item) => item.key && item.key === event.key);
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        change(transpose(current, chosen, (event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 12 : 1)), chosen);
      } else if (event.key === 'Delete' || event.key === 'Backspace') change(remove(current, chosen), null);
      else if (duration) change(setDuration(current, chosen, duration.beats), chosen);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // usa change del render actual

  if (missing) {
    return (
      <Notice title="No encontramos esa partitura." back={{ to: '/partituras', label: 'Volver a Partituras' }} />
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
    setDirty(false);
    navigate(`/partituras/mias/${id}`);
  };

  const confidence = review.confianza;
  const chip = (hand: Hand, index: number) => {
    const event = model[hand][index];
    const active = selection?.hand === hand && selection.index === index;
    const figure = DURATIONS.find((item) => Math.abs(item.beats - event.duration) < 1e-9)?.text ?? `${event.duration} tiempos`;
    return (
      <button
        key={`${hand}-${index}`}
        type="button"
        onClick={() => setSelection({ hand, index })}
        className={`rounded border px-2 py-1 text-left font-datos text-sm transition ${
          active ? 'border-acento bg-acento/15 text-acento' : 'border-linea hover:border-primario'
        }`}
      >
        {event.midis.map((midi) => noteName(midi, naming)).join('+')}
        <span className="block text-sm text-texto-2">{figure}</span>
      </button>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="flex flex-wrap items-center gap-3">
        <Link to={`/partituras/mias/${id}`} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
          ← Partitura
        </Link>
        <input
          value={model.title}
          onChange={(event) => change({ ...model, title: event.target.value })}
          className="min-w-0 flex-1 rounded-md border border-linea bg-superficie-2 px-3 py-1.5 font-titulo text-lg"
          aria-label="Título"
        />
        <label className="flex items-center gap-2 text-sm">
          <span className="etiqueta">BPM</span>
          <input
            type="number"
            min={30}
            max={240}
            value={model.tempo}
            onChange={(event) => change({ ...model, tempo: Math.max(30, Math.min(240, Number(event.target.value) || 80)) })}
            className="w-20 rounded-md border border-linea bg-superficie-2 px-2 py-1.5"
          />
        </label>
        <Button onClick={() => void save()} disabled={!dirty || saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
      </header>
      {!composition && (
        <p className="text-sm text-texto-2">
          Al guardar, la partitura se vuelve a escribir solo con notas y ritmos: se pierden ligaduras de expresión, matices y letra.
        </p>
      )}

      <div className={`grid min-h-0 flex-1 gap-3 ${review.pdfUrl ? 'lg:grid-cols-2' : ''}`}>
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
              <ScoreViewer source={xml} onCursorChange={() => undefined} />
            </div>
          </div>
        </section>
      </div>

      <section className="tarjeta">
        <div className="tarjeta-cuerpo space-y-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-1">
            <span className="etiqueta mr-2">Compás</span>
            {Array.from({ length: count }, (_, i) => i + 1).map((number) => {
              const low = confidence && (confidence[number - 1] ?? 1) < 0.7;
              return (
                <button
                  key={number}
                  type="button"
                  onClick={() => {
                    setMeasure(number);
                    setSelection(null);
                  }}
                  title={low ? 'El lector no está seguro de este compás' : undefined}
                  className={`size-7 rounded font-datos text-sm ${
                    number === measure ? 'bg-primario text-fondo' : low ? 'border border-tarde text-tarde' : 'border border-linea hover:border-primario'
                  }`}
                >
                  {number}
                </button>
              );
            })}
          </div>

          {(['right', 'left'] as Hand[]).map((hand) => (
            <div key={hand} className="flex flex-wrap items-center gap-1.5">
              <span className="etiqueta w-28">{hand === 'right' ? 'Mano derecha' : 'Mano izquierda'}</span>
              {eventsInMeasure(model, hand, measure).map((index) => chip(hand, index))}
              <button
                type="button"
                onClick={() => {
                  const added = insertInMeasure(model, hand, measure, hand === 'right' ? 60 : 48);
                  change(added.model, added.selection);
                }}
                className="rounded border border-dashed border-linea px-2 py-1 text-sm text-texto-2 hover:border-primario hover:text-primario"
              >
                + nota
              </button>
            </div>
          ))}

          {selected && selection && (
            <div className="flex flex-wrap items-center gap-2 border-t border-linea/60 pt-3">
              <Button variant="secondary" className="px-3! py-1.5!" onClick={() => change(transpose(model, selection, 1))} title="Flecha arriba">
                ↑
              </Button>
              <Button variant="secondary" className="px-3! py-1.5!" onClick={() => change(transpose(model, selection, -1))} title="Flecha abajo">
                ↓
              </Button>
              <Button variant="secondary" className="px-3! py-1.5!" onClick={() => change(transpose(model, selection, 12))} title="Mayús + flecha arriba">
                +8va
              </Button>
              <Button variant="secondary" className="px-3! py-1.5!" onClick={() => change(transpose(model, selection, -12))}>
                −8va
              </Button>
              <select
                value={selected.duration}
                onChange={(event) => change(setDuration(model, selection, Number(event.target.value)))}
                className="rounded-md border border-linea bg-superficie-2 px-2 py-1.5 text-sm"
                aria-label="Duración"
              >
                {DURATIONS.map((item) => (
                  <option key={item.beats} value={item.beats}>
                    {item.text}
                    {item.key ? ` (${item.key})` : ''}
                  </option>
                ))}
              </select>
              <Button variant={listening ? 'primary' : 'secondary'} className="px-3! py-1.5!" onClick={() => setListening(!listening)} aria-pressed={listening}>
                {listening ? '🎹 Toca la nota correcta…' : '🎹 Tocar para reemplazar'}
              </Button>
              <Button
                variant="secondary"
                className="px-3! py-1.5!"
                onClick={() => {
                  const added = insertAfter(model, selection);
                  change(added.model, added.selection);
                }}
              >
                + después
              </Button>
              <Button
                variant="secondary"
                className="px-3! py-1.5!"
                onClick={() => {
                  const moved = switchHand(model, selection);
                  change(moved.model, moved.selection);
                }}
              >
                Otra mano
              </Button>
              <Button variant="secondary" className="px-3! py-1.5! text-error!" onClick={() => change(remove(model, selection), null)} title="Supr">
                Borrar
              </Button>
            </div>
          )}
        </div>
      </section>

      <LiveKeyboard compact expected={selected?.midis ?? []} />
    </div>
  );
}
