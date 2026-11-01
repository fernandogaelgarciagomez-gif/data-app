import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { unitLabel } from '../../lessons/content';
import { loadLibrary, type ScoreEntry, type ScoreKind } from '../../score/library';
import { Card } from '../../ui/Card';
import { ImportCard } from './ImportCard';

const KIND_TEXT: Record<ScoreKind, string> = { cancion: 'Canción', ejercicio: 'Ejercicio', ritmo: 'Ritmo' };

export function LibraryScreen() {
  const [entries, setEntries] = useState<ScoreEntry[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadLibrary().then(setEntries, () => setError(true));
  }, []);

  const units = entries ? [...new Set(entries.map((entry) => entry.unidad))].sort((a, b) => a - b) : [];

  return (
    <div className="space-y-8">
      <header>
        <p className="etiqueta mb-2">Biblioteca</p>
        <h1 className="texto-neon font-titulo text-4xl font-bold">Partituras</h1>
        <p className="mt-1 text-texto-2">Abre una partitura y síguela con el cursor. En modo espera, avanza sola cuando tocas la nota correcta.</p>
      </header>

      <ImportCard />

      {error && <p className="text-error">No se pudo cargar la biblioteca. Revisa que la app esté corriendo y recarga la página.</p>}
      {!entries && !error && <p className="font-datos text-sm text-texto-2">Cargando…</p>}

      {units.map((unit) => (
        <section key={unit} aria-labelledby={`unidad-${unit}`}>
          <h2 id={`unidad-${unit}`} className="etiqueta mb-3">
            {unitLabel(unit)}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {entries!
              .filter((entry) => entry.unidad === unit)
              .map((entry, i) => (
                <Link key={entry.id} to={`/partituras/${entry.id}`} className="block h-full rounded-sm focus-visible:outline-offset-4">
                  <Card delay={i * 60} className="h-full">
                    <p className="font-datos text-[0.6875rem] uppercase tracking-[0.18em] text-secundario">{KIND_TEXT[entry.tipo]}</p>
                    <h3 className="mt-1.5 font-titulo text-lg font-semibold">{entry.titulo}</h3>
                    <p className="mt-1 text-sm text-texto-2">
                      {entry.compositor === 'Data' ? 'Ejercicio original' : entry.compositor} · {entry.tempo} BPM
                    </p>
                  </Card>
                </Link>
              ))}
          </div>
        </section>
      ))}

    </div>
  );
}
