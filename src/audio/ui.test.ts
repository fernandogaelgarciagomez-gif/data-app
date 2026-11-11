// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { uiSoundFor } from './ui';

function html(markup: string): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = markup;
  return root;
}

describe('uiSoundFor', () => {
  it('suena un clic en botones y enlaces, también en lo que llevan dentro', () => {
    const root = html('<button id="b"><span id="s">Ir</span></button><a id="a" href="/x">x</a>');
    expect(uiSoundFor(root.querySelector('#b'))).toBe('tick');
    expect(uiSoundFor(root.querySelector('#s'))).toBe('tick');
    expect(uiSoundFor(root.querySelector('#a'))).toBe('tick');
  });

  it('el botón principal suena a confirmar', () => {
    const root = html('<button id="b" data-sonido="confirmar">Empezar</button>');
    expect(uiSoundFor(root.querySelector('#b'))).toBe('confirm');
  });

  it('se calla fuera de los controles, en botones deshabilitados y con data-sonido="no"', () => {
    const root = html('<p id="p">texto</p><button id="d" disabled>x</button><button id="n" data-sonido="no">Escuchar</button>');
    expect(uiSoundFor(root.querySelector('#p'))).toBeNull();
    expect(uiSoundFor(root.querySelector('#d'))).toBeNull();
    expect(uiSoundFor(root.querySelector('#n'))).toBeNull();
    expect(uiSoundFor(null)).toBeNull();
  });
});
