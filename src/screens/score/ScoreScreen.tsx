import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { grantAchievement } from '../../progress/progress';
import { useRememberSong } from '../../progress/activeSongLists';
import { useHardMeasures } from '../../progress/useHardMeasures';
import { Button } from '../../ui/Button';
import { FavoriteButton } from '../../ui/FavoriteButton';
import { FullscreenButton } from '../../ui/FullscreenButton';
import { Notice } from '../../ui/Notice';
import { ExplanationPanel } from './ExplanationPanel';
import { ExportButtons } from './ExportButtons';
import { ScorePractice } from './ScorePractice';
import { useScoreEntry } from './useScoreEntry';

/** Partitura incluida (`/partituras/:id`) o importada por el alumno (`/partituras/mias/:id`). */
export function ScoreScreen({ imported = false }: { imported?: boolean }) {
  const { id = '' } = useParams();
  const { entry, subtitle, composition } = useScoreEntry(id, imported);
  const [explaining, setExplaining] = useState(false);
  const [measures, setMeasures] = useState<number[] | null>(null);
  const hard = useHardMeasures(entry?.id, measures)?.length ?? 0;
  const base = imported ? `/partituras/mias/${id}` : `/partituras/${id}`;

  useEffect(() => {
    setExplaining(false);
    setMeasures(null);
  }, [id, imported]);
  useRememberSong(entry?.id);

  if (entry === undefined) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  if (entry === null) {
    return (
      <Notice title="No encontramos esa partitura." back={{ to: '/partituras', label: 'Volver a Canciones' }} />
    );
  }

  return (
    <ScorePractice
      key={entry.id}
      entry={entry}
      onMeasures={setMeasures}
      overlay={explaining ? <ExplanationPanel entry={entry} onClose={() => setExplaining(false)} /> : undefined}
      header={
        <header className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to={imported ? '/partituras?vista=mias' : '/partituras'} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
            ← {imported ? 'Mis canciones' : 'Canciones'}
          </Link>
          <h1 className="texto-neon font-titulo text-2xl font-bold celular:text-lg">{entry.titulo}</h1>
          <span className="flex items-center gap-1">
            <FavoriteButton id={entry.id} title={entry.titulo} />
            <FullscreenButton />
          </span>
          <p className="text-sm text-texto-2 celular:hidden">{subtitle}</p>
          <div className="ml-auto flex flex-wrap gap-2 celular:gap-1">
            {hard > 0 && (
              <Link
                to={`${base}/dificiles`}
                title="Una práctica corta con los compases donde más fallas"
                aria-label={`Mis compases difíciles: ${hard}`}
                className="inline-flex items-center rounded-md border border-tarde/60 bg-tarde/10 px-3 py-1.5 celular:px-2 text-sm text-tarde hover:border-tarde"
              >
                🎯<span className="celular:hidden">&nbsp;Mis compases difíciles</span>&nbsp;({hard})
              </Link>
            )}
            <Link
              to={`${base}/leccion`}
              title="Por tramos, cada mano, despacio y luego a tiempo"
              className="inline-flex items-center rounded-md border border-linea bg-superficie/60 px-3 py-1.5 celular:px-2 text-sm hover:border-primario hover:text-primario"
            >
              🎓 Aprender paso a paso
            </Link>
            <Button variant="secondary" className="px-3! py-1.5! celular:px-2!" onClick={() => setExplaining(!explaining)} aria-pressed={explaining}>
              ℹ Explicación
            </Button>
            {imported && entry.xml && (
              <details className="relative">
                <summary className="inline-flex cursor-pointer list-none items-center rounded-md border border-linea bg-superficie/60 px-3 py-1.5 text-sm hover:border-primario hover:text-primario">
                  ⇩ Exportar
                </summary>
                <div className="tarjeta absolute right-0 z-20 mt-2 w-80">
                  <div className="tarjeta-cuerpo p-4">
                    <ExportButtons
                      xml={entry.xml}
                      title={entry.titulo}
                      composer={entry.compositor}
                      onExport={composition ? () => void grantAchievement('compositor') : undefined}
                    />
                  </div>
                </div>
              </details>
            )}
            {imported && (
              <Link
                to={`${base}/editar`}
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
