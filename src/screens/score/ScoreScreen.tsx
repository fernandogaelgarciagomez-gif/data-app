import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { loadLibrary, type ScoreEntry } from '../../score/library';
import { ScorePractice } from './ScorePractice';

export function ScoreScreen() {
  const { id } = useParams();
  const [entry, setEntry] = useState<ScoreEntry | null | undefined>(undefined);

  useEffect(() => {
    loadLibrary().then(
      (entries) => setEntry(entries.find((item) => item.id === id) ?? null),
      () => setEntry(null),
    );
  }, [id]);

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
      header={
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <Link to="/partituras" className="font-datos text-xs uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
            ← Partituras
          </Link>
          <h1 className="texto-neon font-titulo text-2xl font-bold">{entry.titulo}</h1>
          <p className="text-sm text-texto-2">
            {entry.compositor === 'Data' ? 'Ejercicio original de Data' : entry.compositor} · Unidad {entry.unidad} · {entry.tempo} BPM
          </p>
        </header>
      }
    />
  );
}
