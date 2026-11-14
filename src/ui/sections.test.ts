import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SECTIONS, pageTitle } from './sections';

describe('pageTitle', () => {
  it('Inicio lleva el título de index.html', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf-8');
    expect(html).toContain(`<title>${pageTitle('/')}</title>`);
  });

  it('cada sección pone su nombre', () => {
    expect(pageTitle('/partituras')).toBe('Partituras · Data Piano');
    expect(pageTitle('/conexion')).toBe('Mi teclado · Data Piano');
    for (const { to, label } of SECTIONS.slice(1)) expect(pageTitle(to)).toBe(`${label} · Data Piano`);
  });

  it('una partitura o una lección abierta conserva el de su sección', () => {
    expect(pageTitle('/partituras/oda-a-la-alegria')).toBe('Partituras · Data Piano');
    expect(pageTitle('/lecciones/1.1')).toBe('Lecciones · Data Piano');
  });

  it('una dirección que no existe se queda con el título de Inicio', () => {
    expect(pageTitle('/no-existe')).toBe('Data Piano · Aprende piano');
  });
});
