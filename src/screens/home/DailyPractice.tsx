// Práctica de hoy (docs/modulos/09-progreso.md): hasta tres tareas cortas de repaso que la app arma con lo que
// ya sabe del alumno. Las reglas están en src/progress/daily.ts; aquí solo se buscan los títulos y se dibuja.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getImported } from '../../import/library';
import { lessonNumber, loadLesson } from '../../lessons/content';
import { RECENT_DAYS, dailyTasks, type DailyTask, type DailyTool } from '../../progress/daily';
import type { Attempt } from '../../progress/db';
import { songsToReview } from '../../progress/reviewStore';
import { recentAttempts, useProgressStore } from '../../progress/progress';
import { localDay } from '../../progress/rules';
import { loadLibrary } from '../../score/library';
import { readStored, writeStored } from '../../state/storage';
import { Card } from '../../ui/Card';

const TOOL_TEXT: Record<DailyTool, { title: string; detail: string }> = {
  lectura: { title: 'Lectura: encuentra la nota', detail: 'Un minuto leyendo notas en el pentagrama.' },
  ritmo: { title: 'Ritmo: lee y toca', detail: 'Dos compases con el metrónomo, en cualquier tecla.' },
  escalas: { title: 'Escalas con digitación', detail: 'Una escala, de subida y de bajada, sin errores.' },
  oido: { title: 'Oído: intervalos', detail: 'Escucha dos notas y di qué intervalo forman.' },
};

/** Las tareas que el alumno ya abrió hoy se guardan por perfil y por día. */
const doneKey = (profileId: number | null, day: string) => `data.hoy.${profileId ?? 'sin-perfil'}.${day}`;

function readDone(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(readStored(key) ?? '[]');
    return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * El título de la lección o de la partitura de cada tarea. Mientras llega no hay valor;
 * `null` quiere decir que la partitura ya no existe (el alumno la borró) y la tarea no se muestra.
 */
function useTaskTitles(tasks: DailyTask[]): Record<string, string | null> {
  const [titles, setTitles] = useState<Record<string, string | null>>({});
  useEffect(() => {
    let cancelled = false;
    const put = (key: string, title: string | null) => !cancelled && setTitles((current) => ({ ...current, [key]: title }));
    for (const task of tasks) {
      if (task.kind === 'leccion') loadLesson(task.lessonId).then((lesson) => put(task.key, lesson.titulo), () => undefined);
      else if (task.kind !== 'herramienta' && task.scoreId.startsWith('mia-')) {
        getImported(Number(task.scoreId.slice(4))).then((score) => put(task.key, score?.titulo ?? null), () => undefined);
      } else if (task.kind !== 'herramienta') {
        loadLibrary().then((entries) => {
          put(task.key, entries.find((item) => item.id === task.scoreId)?.titulo ?? null);
        }, () => undefined);
      }
    }
    return () => {
      cancelled = true;
    };
  }, [tasks]);
  return titles;
}

function taskText(task: DailyTask, title: string | null | undefined): { title: string; detail: string } {
  if (task.kind === 'herramienta') return TOOL_TEXT[task.tool];
  if (task.kind === 'leccion') {
    return {
      title: `Repasa la Lección ${lessonNumber(task.lessonId)}${title ? `: ${title}` : ''}`,
      detail: task.reason === 'estrellas' ? `La dejaste en ${task.stars} de 3 estrellas. Hoy puede salir mejor.` : 'Hace más de una semana que no la tocas.',
    };
  }
  if (task.kind === 'repaso') {
    return {
      title: `Repasa de memoria ${title ?? 'tu canción'}`,
      detail: task.parts === 1 ? 'Una parte que ya te sabías: que no se te olvide.' : `${task.parts} partes que ya te sabías: que no se te olviden.`,
    };
  }
  return {
    title: `Vuelve a tocar ${title ?? 'tu partitura'}`,
    detail: `Tu última pasada completa fue de ${Math.round(task.precision * 100)} %.`,
  };
}

/** La canción que más urge repasar. Las propias que el alumno borró no cuentan. */
async function songToReview(profileId: number, today: string) {
  for (const song of songsToReview(profileId, today)) {
    if (!song.scoreId.startsWith('mia-') || (await getImported(Number(song.scoreId.slice(4))))) return song;
  }
  return undefined;
}

export function DailyPractice() {
  const profileId = useProgressStore((state) => state.profileId);
  const lessons = useProgressStore((state) => state.lessons);
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [review, setReview] = useState<Awaited<ReturnType<typeof songToReview>>>(undefined);
  // El día se fija al abrir Inicio: la lista no cambia mientras la miras
  const [now] = useState(() => Date.now());
  const key = doneKey(profileId, localDay(now));
  const [done, setDone] = useState<string[]>(() => readDone(key));

  useEffect(() => {
    setDone(readDone(key));
    if (profileId === null) return;
    let cancelled = false;
    // Sin los intentos se arma igual, con las lecciones y el ejercicio del día
    void Promise.all([recentAttempts(RECENT_DAYS, now).catch(() => []), songToReview(profileId, localDay(now)).catch(() => undefined)]).then(([list, song]) => {
      if (cancelled) return;
      setReview(song);
      setAttempts(list);
    });
    return () => {
      cancelled = true;
    };
  }, [profileId, key, now]);

  const planned = useMemo(() => (attempts ? dailyTasks({ attempts, lessons: Object.values(lessons), now, review }) : []), [attempts, lessons, now, review]);
  const titles = useTaskTitles(planned);
  const tasks = planned.filter((task) => titles[task.key] !== null);

  const open = (task: DailyTask) => {
    if (done.includes(task.key)) return;
    const next = [...done, task.key];
    setDone(next);
    writeStored(key, JSON.stringify(next));
  };

  if (attempts === null) return null;
  const left = tasks.filter((task) => !done.includes(task.key)).length;

  return (
    <Card title="Práctica de hoy">
      {tasks.length === 0 ? (
        <p className="text-texto-2">Cuando termines tus primeras lecciones, aquí aparecerá cada día un repaso corto hecho para ti.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-texto-2">
            {left === 0 ? '¡Listo por hoy! Mañana hay un repaso nuevo.' : `${tasks.length === 1 ? 'Un repaso corto' : `${tasks.length} repasos cortos`}, en este orden. Unos 10 minutos.`}
          </p>
          <ol className="grid gap-3 md:grid-cols-3">
            {tasks.map((task, i) => {
              const text = taskText(task, titles[task.key]);
              const isDone = done.includes(task.key);
              return (
                <li key={task.key}>
                  <Link
                    to={task.to}
                    onClick={() => open(task)}
                    className={`flex h-full gap-3 rounded-md border p-3 transition hover:border-primario hover:bg-superficie-2/50 ${isDone ? 'border-ok/50 bg-ok/5' : 'border-linea bg-fondo/40'}`}
                  >
                    {/* Forma además de color, como en la calificación */}
                    <span className={`font-datos text-xl ${isDone ? 'text-ok' : 'text-acento'}`} aria-hidden="true">
                      {isDone ? '✓' : i + 1}
                    </span>
                    <span>
                      <span className="block font-titulo font-semibold">{text.title}</span>
                      <span className="mt-1 block text-sm text-texto-2">
                        {text.detail}
                        {isDone && ' Ya la abriste hoy.'}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Card>
  );
}
