import { usePwaStore } from '../pwa/register';
import { Button } from './Button';

/** Aviso de versión nueva, abajo a la izquierda. La página solo se recarga cuando el alumno lo pide. */
export function UpdateBanner() {
  const { needRefresh, update } = usePwaStore();
  if (!needRefresh) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 tarjeta animate-entrar" role="status">
      <div className="tarjeta-cuerpo flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="text-sm">Hay una versión nueva de Data Piano.</span>
        <Button className="px-3! py-1.5!" onClick={update}>
          Actualizar
        </Button>
        <button type="button" className="text-sm text-texto-2 hover:text-texto" onClick={() => usePwaStore.setState({ needRefresh: false })}>
          Después
        </button>
      </div>
    </div>
  );
}
