import type { ReactNode } from 'react';

/** Una imagen de lección: su descripción (para lectores de pantalla y la galería) y cómo dibujarla. */
export type LessonImageEntry = { alt: string; render: () => ReactNode };
