import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getImported } from '../../import/library';
import { useProgressStore } from '../../progress/progress';
import { unitLabel } from '../../lessons/content';
import { loadLibrary, type ScoreEntry } from '../../score/library';
import { Button } from '../../ui/Button';
import { ExplanationPanel } from './ExplanationPanel';
import { ScorePractice } from './ScorePractice';

const ORIGIN_TEXT = { musicxml: 'MusicXML', midi: 'MIDI', pdf: 'PDF', mp3: 'MP3 a piano' } as const;

/** Partitura incluida (`/partituras/:id`) o importada por el alumno (`/partituras/mias/:id`). */
export function ScoreScreen({ imported = false }: { imported?: boolean }) {
  const { id = '' } = useParams();
  const profileId = useProgressStore((state) => state.profileId);
  const [entry, setEntry] = useState<ScoreEntry | null | undefined>(undefined);
  const [subtitle, setSubtitle] = useState('');
  const [explaining, setExplaining] = useState(false);

  useEffect(() => {
    setEntry(undefined);
    setExplaining(false);
    if (imported) {
      if (profileId === null) return;
      getImported(Number(id)).then(
        (score) => {
          if (!score) return setEntry(null);
          setEntry({ id: `mia-${score.id}`, archivo: '', titulo: score.titulo, compositor: score.autor, unidad: 0, tipo: 'ejercicio', tempo: score.tempo, xml: score.musicxml });
          setSubtitle(`Importada de ${ORIGIN_TEXT[score.origen]}${score.autor ? ` · ${score.autor}` : ''}${score.editada ? ' · corregida' : ''} · ${score.tempo} BPM`);
        },
        () => setEntry(null),
      );
      return;
    }
    loadLibrary().then(
      (entries) => {
        const found = entries.find((item) => item.id === id) ?? null;
        setEntry(found);
        if (found) setSubtitle(`${found.compositor === 'Data' ? 'Ejercicio original de Data' : found.compositor} · ${unitLabel(found.unidad)} · ${found.tempo} BPM`);
      },
      () => setEntry(null),
    );
  }, [id, imported, profileId]);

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
    <ScorePractice
      key={entry.id}
      entry={entry}
      overlay={explaining ? <ExplanationPanel entry={entry} onClose={() => setExplaining(false)} /> : undefined}
      header={
        <header className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to="/partituras" className="font-datos text-xs uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
            ← Partituras
          </Link>
          <h1 className="texto-neon font-titulo text-2xl font-bold">{entry.titulo}</h1>
          <p className="text-sm text-texto-2">{subtitle}</p>
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" className="px-3! py-1.5!" onClick={() => setExplaining(!explaining)} aria-pressed={explaining}>
              ℹ Explicación
            </Button>
            {imported && (
              <Link
                to={`/partituras/mias/${id}/editar`}
                className="inline-flex items-center rounded-md border border-linea bg-superficie/60 px-3 py-1.5 text-sm hover:border-primario hover:text-primario"
              >
                ✎ Corregir
              </Link>
            )}
          </div>
        </header>
      }
    />
  );
}
