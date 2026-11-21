import { useEffect, useState } from 'react';
import { loadLesson, loadUnits, lessonNumber } from '../../lessons/content';
import { LESSON_IMAGES, LessonImage } from '../../lessons/images';

type Use = { name: string; lesson: string; text: string };

/**
 * Galería de las imágenes de las lecciones, para revisarlas de un vistazo (Fer y el maestro). No está en las
 * pestañas: se abre en /imagenes. Cada imagen va con la lección que la usa y el texto que la acompaña.
 */
export function ImagesScreen() {
  const [uses, setUses] = useState<Use[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const units = await loadUnits();
      const lessons = await Promise.all(units.flatMap((unit) => unit.lecciones).map(loadLesson));
      const found = lessons.flatMap((lesson) =>
        lesson.pasos.flatMap((step) => ('imagen' in step && step.imagen ? [{ name: step.imagen, lesson: `${lessonNumber(lesson.id)} · ${lesson.titulo}`, text: 'texto' in step ? step.texto : '' }] : [])),
      );
      if (!cancelled) setUses(found);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    // Página de revisión: muchas imágenes, se desplazan dentro de su panel
    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">
      <header>
        <p className="etiqueta mb-2">Revisión</p>
        <h1 className="texto-neon font-titulo text-4xl font-bold">Imágenes de las lecciones</h1>
        <p className="mt-1 text-texto-2">
          {Object.keys(LESSON_IMAGES).length} imágenes, cada una con la lección que la usa y el texto que la acompaña.
        </p>
      </header>
      {!uses && <p className="font-datos text-sm text-texto-2">Cargando…</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        {uses?.map((use) => (
          <section key={`${use.lesson}-${use.name}`} className="space-y-2 rounded-lg border border-linea/70 bg-superficie/70 p-4">
            <p className="font-datos text-sm uppercase tracking-[0.14em] text-secundario">
              Lección {use.lesson} · <span className="text-texto-2 normal-case">{use.name}</span>
            </p>
            <LessonImage name={use.name} />
            <p className="text-sm text-texto-2">{use.text.replace(/\*\*/g, '')}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
