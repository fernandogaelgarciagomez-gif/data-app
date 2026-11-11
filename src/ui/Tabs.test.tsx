// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tabs } from './Tabs';

afterEach(cleanup);

function Example() {
  const [selected, setSelected] = useState<'a' | 'b' | 'c'>('a');
  return (
    <Tabs
      label="Ejemplo"
      selected={selected}
      onSelect={setSelected}
      tabs={[
        { id: 'a', label: 'Uno' },
        { id: 'b', label: 'Dos' },
        { id: 'c', label: 'Tres' },
      ]}
    >
      <p>Contenido {selected}</p>
    </Tabs>
  );
}

describe('Tabs', () => {
  it('muestra el contenido de la pestaña elegida', () => {
    render(<Example />);
    expect(screen.getByRole('tab', { name: 'Uno' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'Dos' }));
    expect(screen.getByRole('tabpanel').textContent).toBe('Contenido b');
  });

  it('se mueve con las flechas y da la vuelta', () => {
    render(<Example />);
    const list = screen.getByRole('tablist');
    fireEvent.keyDown(list, { key: 'ArrowLeft' });
    expect(screen.getByRole('tabpanel').textContent).toBe('Contenido c');
    fireEvent.keyDown(list, { key: 'Home' });
    expect(screen.getByRole('tabpanel').textContent).toBe('Contenido a');
  });
});
