import { useAudioStore } from '../state/audioStore';

/**
 * Al recargar la página, el navegador no deja sonar nada hasta que haya un clic, y las teclas del piano no cuentan
 * (docs/modulos/04-metronomo.md). Se quita solo con cualquier clic, que es lo que activa el sonido.
 */
export function SoundBlockedBanner() {
  const blocked = useAudioStore((state) => state.blocked);
  if (!blocked) return null;
  return (
    <div className="fixed inset-x-0 top-20 z-50 flex justify-center px-4" role="alert">
      <button type="button" className="tarjeta animate-entrar border-acento/60" data-sonido="no">
        <span className="tarjeta-cuerpo block px-5 py-3">
          <strong className="text-acento">🔊 Haz clic para activar el sonido y el metrónomo.</strong> El navegador lo pide al abrir la página.
        </span>
      </button>
    </div>
  );
}
