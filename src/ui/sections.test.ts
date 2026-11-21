import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SECTIONS, oldToolsTarget, pageTitle } from './sections';

describe('pageTitle', () => {
  it('Inicio lleva el título de index.html', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf-8');
    expect(html).toContain(`<title>${pageTitle('/')}</title>`);
  });

  it('cada sección pone su nombre', () => {
    expect(pageTitle('/partituras')).toBe('Canciones · Data Piano');
    expect(pageTitle('/ejercicios')).toBe('Ejercicios · Data Piano');
    for (const { to, label } of SECTIONS.slice(1)) expect(pageTitle(to)).toBe(`${label} · Data Piano`);
  });

  it('Ajustes y Mi teclado, sin pestaña, también ponen su nombre', () => {
    expect(pageTitle('/ajustes')).toBe('Ajustes · Data Piano');
    expect(pageTitle('/conexion')).toBe('Mi teclado · Data Piano');
  });

  it('una partitura o una lección abierta conserva el de su sección', () => {
    expect(pageTitle('/partituras/oda-a-la-alegria')).toBe('Canciones · Data Piano');
    expect(pageTitle('/lecciones/1.1')).toBe('Lecciones · Data Piano');
  });

  it('una dirección que no existe se queda con el título de Inicio', () => {
    expect(pageTitle('/no-existe')).toBe('Data Piano · Aprende piano');
  });
});

describe('oldToolsTarget', () => {
  it('lleva cada herramienta a su nuevo lugar', () => {
    expect(oldToolsTarget('oido')).toBe('/ejercicios?vista=oido');
    expect(oldToolsTarget('componer')).toBe('/partituras?vista=grabar');
    expect(oldToolsTarget('mp3')).toBe('/partituras?vista=mp3');
    expect(oldToolsTarget('video')).toBe('/partituras?vista=video');
  });

  it('sin vista o con una que no existe, va a Ejercicios', () => {
    expect(oldToolsTarget(null)).toBe('/ejercicios');
    expect(oldToolsTarget('nada')).toBe('/ejercicios');
  });
});
