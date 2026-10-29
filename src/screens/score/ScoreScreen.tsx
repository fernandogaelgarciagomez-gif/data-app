import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { midiBus } from '../../midi/bus';
import { noteName } from '../../music/notes';
import { loadLibrary, scoreUrl, type ScoreEntry } from '../../score/library';
import { ScoreViewer, type CursorState, type ScoreViewerHandle } from '../../score/ScoreViewer';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Toggle } from '../../ui/Toggle';

const START: CursorState = { expected: [], atStart: true, atEnd: false };

export function ScoreScreen() {
  const { id } = useParams();
  const [entry, setEntry] = useState<ScoreEntry | null | undefined>(undefined);
  const [cursor, setCursor] = useState<CursorState>(START);
  const [follow, setFollow] = useState(true);
  const viewer = useRef<ScoreViewerHandle>(null);
  const naming = useSettingsStore((state) => state.naming);

  // Valores actuales para los listeners del bus y del teclado
  const latest = useRef({ cursor, follow });
  latest.current = { cursor, follow };
  const played = useRef(new Set<number>());

  useEffect(() => {
    loadLibrary().then(
      (entries) => setEntry(entries.find((item) => item.id === id) ?? null),
      () => setEntry(null),
    );
  }, [id]);

  // Cada posición nueva empieza sin notas tocadas; con "avanzar al tocar", los silencios se saltan solos.
  useEffect(() => {
    played.current.clear();
    if (follow && cursor.expected.length === 0 && !cursor.atEnd) viewer.current?.next();
  }, [cursor, follow]);

  // Avanzar al tocar: cuando suenan todas las notas de la posición actual, el cursor pasa a la siguiente.
  useEffect(
    () =>
      midiBus.on('noteOn', (event) => {
        const { cursor: current, follow: following } = latest.current;
        if (!following || current.atEnd || !current.expected.includes(event.midi)) return;
        played.current.add(event.midi);
        if (current.expected.every((midi) => played.current.has(midi))) viewer.current?.next();
      }),
    [],
  );

  // Flechas izquierda/derecha para mover el cursor
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
      if (event.key === 'ArrowRight') viewer.current?.next();
      if (event.key === 'ArrowLeft') viewer.current?.previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (entry === undefined) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  if (entry === null) {
    return (
      <div className="space-y-4">
        <p className="text-error">No encontramos esa partitura.</p>
        <Link to="/partituras" className="text-primario hover:underline">
          ← Volver a Partituras
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link to="/partituras" className="font-datos text-xs uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
          ← Partituras
        </Link>
        <h1 className="texto-neon font-titulo text-4xl font-bold">{entry.titulo}</h1>
        <p className="text-texto-2">
          {entry.compositor === 'Data' ? 'Ejercicio original de Data' : entry.compositor} · Unidad {entry.unidad} · {entry.tempo} BPM
        </p>
      </header>

      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => viewer.current?.reset()} disabled={cursor.atStart} aria-label="Volver al inicio">
              ⏮
            </Button>
            <Button variant="secondary" onClick={() => viewer.current?.previous()} disabled={cursor.atStart}>
              ◀ Anterior
            </Button>
            <Button variant="secondary" onClick={() => viewer.current?.next()} disabled={cursor.atEnd}>
              Siguiente ▶
            </Button>
          </div>
          <div className="w-52">
            <Toggle
              label="Avanzar al tocar"
              value={follow ? 'si' : 'no'}
              options={[
                { value: 'si', text: 'Sí' },
                { value: 'no', text: 'No' },
              ]}
              onChange={(value) => setFollow(value === 'si')}
            />
          </div>
          <p className="ml-auto font-datos text-sm" aria-live="polite">
            {cursor.atEnd ? (
              <span className="text-ok">¡Terminaste! Da clic en ⏮ para tocarla otra vez.</span>
            ) : cursor.expected.length > 0 ? (
              <>
                <span className="text-texto-2">Toca: </span>
                <span className="text-acento">{cursor.expected.map((midi) => noteName(midi, naming)).join(' + ')}</span>
              </>
            ) : null}
          </p>
        </div>
      </Card>

      <Card>
        <ScoreViewer ref={viewer} url={scoreUrl(entry)} onCursorChange={setCursor} />
      </Card>

      <LiveKeyboard expected={cursor.atEnd ? [] : cursor.expected} />
    </div>
  );
}
