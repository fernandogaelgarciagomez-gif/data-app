import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { loadLibrary, type ScoreEntry, type ScoreKind } from '../../score/library';
import { Card } from '../../ui/Card';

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
        <p className="mt-1 text-texto-2">Abre una partitura y síguela con el cursor. Con "Avanzar al tocar", avanza sola cuando tocas las notas.</p>
      </header>

      {error && <p className="text-error">No se pudo cargar la biblioteca. Revisa que la app esté corriendo y recarga la página.</p>}
      {!entries && !error && <p className="font-datos text-sm text-texto-2">Cargando…</p>}

      {units.map((unit) => (
        <section key={unit} aria-labelledby={`unidad-${unit}`}>
          <h2 id={`unidad-${unit}`} className="etiqueta mb-3">
            Unidad {unit}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {entries!
              .filter((entry) => entry.unidad === unit)
              .map((entry, i) => (
                <Link key={entry.id} to={`/partituras/${entry.id}`} className="block rounded-sm focus-visible:outline-offset-4">
                  <Card delay={i * 60}>
                    <p className="font-datos text-[11px] uppercase tracking-[0.18em] text-secundario">{KIND_TEXT[entry.tipo]}</p>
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

      <Card title="Tus partituras">
        <p className="text-sm text-texto-2">Pronto podrás importar tus propias partituras en PDF, MusicXML o MIDI (semana 6).</p>
      </Card>
    </div>
  );
}
