import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useMidiStore } from '../state/midiStore';

/**
 * Aviso de que el teclado se desconectó a media sesión (docs/modulos/01-midi.md). Solo sale si antes estaba
 * conectado, y se quita solo en cuanto vuelve.
 */
export function KeyboardLostBanner() {
  const [lost, setLost] = useState(false);

  useEffect(
    () =>
      useMidiStore.subscribe((state, previous) => {
        if (state.status === 'connected') setLost(false);
        else if (previous.status === 'connected') setLost(true);
      }),
    [],
  );

  if (!lost) return null;
  return (
    <div className="fixed inset-x-0 top-20 z-50 flex justify-center px-4" role="alert">
      <div className="tarjeta animate-entrar border-error/60">
        <div className="tarjeta-cuerpo flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="text-sm">
            <strong className="text-error">Se desconectó tu teclado.</strong> Revisa el cable USB y que esté encendido.
          </span>
          <Link to="/conexion" className="text-sm text-secundario hover:underline" onClick={() => setLost(false)}>
            Mi teclado
          </Link>
          <button type="button" className="text-sm text-texto-2 hover:text-texto" onClick={() => setLost(false)}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
