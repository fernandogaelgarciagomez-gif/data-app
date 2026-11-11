// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Lesson } from '../content';
import { LESSON_IMAGES, LessonImage } from '.';
import { keyboardImages } from './keyboardImages';
import { otherImages } from './otherImages';

afterEach(cleanup);

const dir = join(__dirname, '../../../public/contenido/lecciones');
const used = new Set(
  readdirSync(dir).flatMap((file) =>
    (JSON.parse(readFileSync(join(dir, file), 'utf8')) as Lesson).pasos.flatMap((step) => ('imagen' in step && step.imagen ? [step.imagen] : [])),
  ),
);

describe('imágenes de las lecciones', () => {
  it('existe cada imagen que piden las lecciones, y no sobra ninguna', () => {
    expect(used.size).toBe(69);
    expect([...used].filter((name) => !LESSON_IMAGES[name])).toEqual([]);
    expect(Object.keys(LESSON_IMAGES).filter((name) => !used.has(name))).toEqual([]);
  });

  it('cada imagen tiene una descripción para lectores de pantalla', () => {
    for (const [name, image] of Object.entries(LESSON_IMAGES)) expect(image.alt.length, name).toBeGreaterThan(20);
  });

  // Los pentagramas necesitan las fuentes del navegador; el teclado y las demás se dibujan sin ellas
  it('las imágenes de teclado y las demás se dibujan como SVG', () => {
    for (const name of Object.keys({ ...keyboardImages, ...otherImages })) {
      const { container, unmount } = render(<LessonImage name={name} />);
      expect(container.querySelector('svg'), name).not.toBeNull();
      expect(container.querySelector('figure')?.getAttribute('aria-label')).toBe(LESSON_IMAGES[name].alt);
      unmount();
    }
  });

  it('un nombre que no existe no dibuja nada', () => {
    const { container } = render(<LessonImage name="no-existe.svg" />);
    expect(container.innerHTML).toBe('');
  });
});
