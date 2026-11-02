// Imágenes de las lecciones (docs/modulos/05-lecciones.md). Se dibujan en el código y no como archivos .svg: los
// pentagramas usan VexFlow con su fuente de música, que un .svg suelto no podría cargar, y así siguen los colores de la
// app y los nombres de notas de Ajustes. Las lecciones las piden por nombre en el campo `imagen` ("octava.svg").
import { keyboardImages } from './keyboardImages';
import { otherImages } from './otherImages';
import { staffImages } from './staffImages';
import type { LessonImageEntry } from './types';

export const LESSON_IMAGES: Record<string, LessonImageEntry> = { ...keyboardImages, ...staffImages, ...otherImages };

/** La imagen de un paso, en un recuadro; si el nombre no existe, no muestra nada (el paso se entiende con el texto). */
export function LessonImage({ name, className = '' }: { name: string; className?: string }) {
  const image = LESSON_IMAGES[name];
  if (!image) return null;
  return (
    <figure role="img" aria-label={image.alt} className={`rounded-lg border border-linea/70 bg-fondo/50 p-3 ${className}`}>
      {image.render()}
    </figure>
  );
}
