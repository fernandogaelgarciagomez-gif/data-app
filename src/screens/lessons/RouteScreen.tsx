import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { lessonNumber, lessonOrder, loadLesson, loadUnits, mainOrder, unitLabel, type Lesson, type Unit } from '../../lessons/content';
import { draftStep } from '../../progress/lessonDraft';
import { useProgressStore } from '../../progress/progress';
import { completedUnits, isLessonOpen, nextLesson, unitComplete } from '../../progress/rules';
import { ButtonLink } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { FitBox } from '../../ui/FitBox';
import { Screen } from '../../ui/Screen';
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
  const step = draftStep(progress.profileId, next ? lessons[next] : null);

  // La unidad que se ve: la que elijas o, al entrar, la de la lección que sigue
  const [picked, setPicked] = useState<number | null>(null);
  const shownId = picked ?? units?.find((unit) => next && unit.lecciones.includes(next))?.id ?? units?.[0]?.id;
  const shown = units?.find((unit) => unit.id === shownId);

  return (
    <Screen
      label="Ruta de aprendizaje"
      title="Lecciones"
      description={`${completed.size} de ${order.length} lecciones · ${unitsDone.length} unidades completas`}
      layout="fill"
      actions={
        next &&
        lessons[next] && (
          <ButtonLink to={`/lecciones/${next}`}>
            {completed.size === 0 && step === null ? 'Empezar' : 'Continuar'}: {lessonNumber(next)} {lessons[next].titulo}
            {step ? `, paso ${step}` : ''} →
          </ButtonLink>
        )
      }
    >
      {error && <p className="text-error">No se pudieron cargar las lecciones. Recarga la página.</p>}
      {!units && !error && <p className="font-datos text-sm text-texto-2">Cargando…</p>}

      {units && shown && (
        // Las unidades a la izquierda y las lecciones de la elegida a la derecha: la ruta completa cabe sin scroll
        <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[17rem_1fr]">
          <nav aria-label="Unidades" className="min-h-0 overflow-y-auto pr-1">
            <ul className="space-y-1.5">
              {units.map((unit) => {
                const done = unit.lecciones.filter((id) => completed.has(id)).length;
                const active = unit.id === shown.id;
                const locked = !isLessonOpen(unit.lecciones[0], units, completed);
                return (
                  <li key={unit.id}>
                    <button
                      type="button"
                      onClick={() => setPicked(unit.id)}
                      aria-current={active ? 'true' : undefined}
                      className={`w-full rounded-md border px-3 py-2 text-left transition ${
                        active ? 'border-primario bg-primario/15 shadow-[0_0_14px_rgb(180_108_255/0.25)]' : 'border-linea/70 bg-superficie/50 hover:border-primario/60'
                      } ${locked ? 'opacity-55' : ''}`}
                    >
                      <span className="flex items-center justify-between gap-2 font-datos text-sm uppercase tracking-[0.12em] text-secundario">
                        {unitLabel(unit.id)}
                        <span className="normal-case tracking-normal text-texto-2">
                          {locked ? '🔒' : unitComplete(unit, completed) ? <span className="text-ok">✓</span> : `${done}/${unit.lecciones.length}`}
                        </span>
                      </span>
                      <span className="block truncate font-titulo text-sm">{unit.titulo}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <FitBox>
            <section aria-labelledby={`unidad-${shown.id}`}>
              <h2 id={`unidad-${shown.id}`} className="mb-3 flex items-center gap-3">
                <span className="etiqueta">{unitLabel(shown.id)}</span>
                <span className="font-titulo text-xl">{shown.titulo}</span>
                {unitComplete(shown, completed) && <span className="font-datos text-sm text-ok">✓ completa</span>}
              </h2>
              {shown.extra && shown.despuesDe && (
                <p className="-mt-1 mb-3 text-sm text-texto-2">Opcional. Se abre al terminar la Unidad {shown.despuesDe} y no bloquea las demás.</p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {shown.lecciones.map((id, i) => {
                  const lesson = lessons[id];
                  const open = isLessonOpen(id, units, completed);
                  const saved = progress.lessons[id];
                  const body = (
                    <Card delay={i * 50} className={`h-full ${open ? '' : 'opacity-50'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-datos text-sm uppercase tracking-[0.18em] text-secundario">Lección {lessonNumber(id)}</p>
                        {!open && <span aria-label="Con candado">🔒</span>}
                        {id === next && open && !saved?.completada && <span className="font-datos text-sm text-acento">SIGUE</span>}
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
          </FitBox>
        </div>
      )}
    </Screen>
  );
}
