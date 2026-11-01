import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { lessonNumber, lessonOrder, loadLesson, loadUnits, mainOrder, unitLabel, type Lesson, type Unit } from '../../lessons/content';
import { useProgressStore } from '../../progress/progress';
import { completedUnits, isLessonOpen, nextLesson, unitComplete } from '../../progress/rules';
import { ButtonLink } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Stars } from '../score/ResultsPanel';

/** Ruta de unidades con candados y estrellas (docs/07-pantallas.md, "Ruta"). */
export function RouteScreen() {
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [lessons, setLessons] = useState<Record<string, Lesson>>({});
  const [error, setError] = useState(false);
  const progress = useProgressStore();

  useEffect(() => {
    loadUnits()
      .then(async (list) => {
        setUnits(list);
        const loaded = await Promise.all(lessonOrder(list).map((id) => loadLesson(id)));
        setLessons(Object.fromEntries(loaded.map((lesson) => [lesson.id, lesson])));
      })
      .catch(() => setError(true));
  }, []);

  const order = useMemo(() => (units ? mainOrder(units) : []), [units]);
  const completed = useMemo(
    () => new Set(Object.values(progress.lessons).filter((item) => item.completada).map((item) => item.leccionId)),
    [progress.lessons],
  );
  const unitsDone = units ? completedUnits(units, completed) : [];
  const next = nextLesson(order, completed);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="etiqueta mb-2">Ruta de aprendizaje</p>
          <h1 className="texto-neon font-titulo text-4xl font-bold">Lecciones</h1>
          <p className="mt-1 text-texto-2">
            {completed.size} de {order.length} lecciones · {unitsDone.length} unidades completas
          </p>
        </div>
        {next && lessons[next] && (
          <ButtonLink to={`/lecciones/${next}`}>
            {completed.size === 0 ? 'Empezar' : 'Continuar'}: {lessonNumber(next)} {lessons[next].titulo} →
          </ButtonLink>
        )}
      </header>

      {error && <p className="text-error">No se pudieron cargar las lecciones. Recarga la página.</p>}
      {!units && !error && <p className="font-datos text-sm text-texto-2">Cargando…</p>}

      {units?.map((unit) => (
        <section key={unit.id} aria-labelledby={`unidad-${unit.id}`}>
          <h2 id={`unidad-${unit.id}`} className="mb-3 flex items-center gap-3">
            <span className="etiqueta">{unitLabel(unit.id)}</span>
            <span className="font-titulo text-lg">{unit.titulo}</span>
            {unitComplete(unit, completed) && <span className="font-datos text-xs text-ok">✓ completa</span>}
          </h2>
          {unit.extra && unit.despuesDe && (
            <p className="-mt-1 mb-3 text-sm text-texto-2">
              Opcional. Se abre al terminar la Unidad {unit.despuesDe} y no bloquea las demás.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {unit.lecciones.map((id, i) => {
              const lesson = lessons[id];
              const open = isLessonOpen(id, units, completed);
              const saved = progress.lessons[id];
              const body = (
                <Card delay={i * 50} className={`h-full ${open ? '' : 'opacity-50'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-datos text-[0.6875rem] uppercase tracking-[0.18em] text-secundario">Lección {lessonNumber(id)}</p>
                    {!open && <span aria-label="Con candado">🔒</span>}
                    {id === next && open && !saved?.completada && <span className="font-datos text-[0.625rem] text-acento">SIGUE</span>}
                  </div>
                  <h3 className="mt-1.5 font-titulo text-lg font-semibold">{lesson?.titulo ?? '…'}</h3>
                  <p className="mt-1 text-sm text-texto-2">{lesson ? `${lesson.duracionMin} min · ${lesson.pasos.length} pasos` : ''}</p>
                  <div className="mt-2 h-8">{saved?.completada ? <Stars count={saved.estrellas} /> : null}</div>
                </Card>
              );
              return open ? (
                <Link key={id} to={`/lecciones/${id}`} className="block h-full rounded-sm focus-visible:outline-offset-4">
                  {body}
                </Link>
              ) : (
                <div key={id} className="h-full">
                  {body}
                </div>
              );
            })}
          </div>
        </section>
      ))}

    </div>
  );
}
