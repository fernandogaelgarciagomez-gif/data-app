import { FitBox } from '../../ui/FitBox';
import { useEffect, useMemo, useState } from 'react';
import { lessonNumber, loadLesson, loadUnits, mainOrder, type Lesson, type Unit } from '../../lessons/content';
import { draftStep } from '../../progress/lessonDraft';
import { useProgressStore } from '../../progress/progress';
import { completedUnits, localDay, nextLesson, streakAtRisk, streakDays } from '../../progress/rules';
import { Bit3D } from '../../ui/Bit3D';
import { ButtonLink } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { APP_VERSION } from '../../version';
import { DailyPractice } from './DailyPractice';

const EQ_BARS = [0.6, 1, 0.75, 0.9, 0.5, 0.85, 0.65, 1, 0.7, 0.55, 0.95, 0.6];
const SLEEP_DAYS = 3;

/** Días desde la última práctica (null si nunca). */
function daysSinceLastPractice(days: { fecha: string; minutos: number }[], today: string): number | null {
  const practiced = days.filter((day) => day.minutos > 0).map((day) => day.fecha).sort();
  const last = practiced[practiced.length - 1];
  if (!last) return null;
  const toDate = (day: string) => {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date).getTime();
  };
  return Math.round((toDate(today) - toDate(last)) / 86_400_000);
}

export function HomeScreen() {
  const progress = useProgressStore();
  const [units, setUnits] = useState<Unit[]>([]);
  const [nextUp, setNextUp] = useState<Lesson | null>(null);

  const order = useMemo(() => mainOrder(units), [units]);
  const completed = useMemo(
    () => new Set(Object.values(progress.lessons).filter((item) => item.completada).map((item) => item.leccionId)),
    [progress.lessons],
  );
  const next = nextLesson(order, completed);

  useEffect(() => {
    loadUnits().then(setUnits, () => setUnits([]));
  }, []);
  useEffect(() => {
    if (next) loadLesson(next).then(setNextUp, () => setNextUp(null));
  }, [next]);

  // Si la dejaste a medias, en qué paso ibas
  const step = nextUp?.id === next ? draftStep(progress.profileId, nextUp) : null;

  const today = localDay(Date.now());
  const streak = streakDays(progress.days, today);
  const minutesToday = Math.round(progress.days.find((day) => day.fecha === today)?.minutos ?? 0);
  const away = daysSinceLastPractice(progress.days, today);
  const sleeping = away !== null && away >= SLEEP_DAYS;
  const level = completedUnits(units, completed).length;

  return (
    // Todo Inicio cabe en la ventana: a la izquierda la bienvenida y tu día, a la derecha Bit y la práctica de hoy
    <FitBox>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-5">
          <p className="etiqueta">Prototipo v{APP_VERSION}</p>
          <h1 className="resplandor">
            <span className="texto-neon block font-titulo text-6xl font-bold tracking-[0.25em] sm:text-7xl">DATA</span>
            <span className="texto-neon block font-titulo text-3xl font-bold tracking-[0.25em] sm:text-4xl">PIANO</span>
          </h1>
          <p className="font-titulo text-2xl text-texto">
            Un maestro de piano de costo bajo o mínimo que <span className="text-secundario">escucha</span> lo que tocas.
          </p>
          <p className="max-w-xl text-texto-2">
            Conecta tu teclado por USB y aprende desde cero: Data Piano reconoce cada tecla, la dibuja en la partitura y te dice si fue la nota
            correcta, a tiempo y con la fuerza indicada.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {next && <ButtonLink to={`/lecciones/${next}`}>{completed.size === 0 && step === null ? 'Empezar la Lección 1.1' : `Continuar: Lección ${lessonNumber(next)}${step ? `, paso ${step}` : ''}`} →</ButtonLink>}
            <ButtonLink to="/conexion" variant="secondary">
              Probar mi teclado
            </ButtonLink>
            <ButtonLink to="/exposicion" variant="secondary">
              Modo exposición
            </ButtonLink>
            <div className="flex h-8 items-end gap-1" aria-hidden="true">
              {EQ_BARS.map((peak, i) => (
                <span
                  key={i}
                  className="w-1.5 origin-bottom rounded-sm bg-gradient-to-t from-primario to-secundario"
                  style={{
                    height: `${peak * 100}%`,
                    animation: `ecualizador ${0.7 + (i % 4) * 0.18}s ease-in-out ${i * 0.07}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>

          <section className="grid gap-4 sm:grid-cols-3" aria-label="Hoy">
            <Card>
              <p className="etiqueta">Sigue</p>
              <h2 className="mt-2 font-titulo text-lg font-semibold">{next ? `Lección ${lessonNumber(next)}` : '…'}</h2>
              <p className="mt-1 text-sm text-texto-2">{nextUp?.titulo ?? ''}</p>
              {step && nextUp && <p className="mt-1 text-sm text-acento">Vas en el paso {step} de {nextUp.pasos.length}</p>}
            </Card>
            <Card delay={80}>
              <p className="etiqueta">Racha</p>
              <p className="mt-2 font-datos text-3xl">
                {streak} <span className="text-base text-texto-2">{streak === 1 ? 'día' : 'días'}</span>
              </p>
              <p className="mt-1 text-sm text-texto-2">
                {streakAtRisk(progress.days, today)
                  ? `Te faltan ${Math.max(0, 5 - minutesToday)} minutos hoy para no perderla.`
                  : sleeping
                    ? 'Bit se quedó dormido. ¡Despiértalo con unas notas!'
                    : 'Un día cuenta con 5 minutos tocando.'}
              </p>
            </Card>
            <Card delay={160}>
              <p className="etiqueta">Hoy</p>
              <p className="mt-2 font-datos text-3xl">
                {minutesToday} <span className="text-base text-texto-2">min</span>
              </p>
              <p className="mt-1 text-sm text-texto-2">
                {completed.size} lecciones completadas · {Object.keys(progress.achievements).length} logros
              </p>
            </Card>
          </section>
        </div>

        <div className="space-y-4">
          <div className="mx-auto max-w-sm">
            <Bit3D level={level} mood={sleeping ? 'sleep' : 'normal'} />
          </div>
          <DailyPractice />
        </div>
      </div>
    </FitBox>
  );
}
