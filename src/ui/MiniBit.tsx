// Mini Bit mientras tocas (docs/modulos/11-mascota-y-narracion.md): chico, en una orilla que no tape la partitura
// ni el teclado. Un clic lo esconde y deja solo la luz de su antena para volver a mostrarlo (Ajustes → Bit).
// No aparece en pantallas angostas.
import { useSettingsStore } from '../state/settingsStore';
import { Bit3D } from './Bit3D';
import { useBitLevel } from './useBitLevel';
import { useMedia } from './usePhone';

type MiniBitProps = {
  className?: string;
  /** Tamaño del lienzo (clases de Tailwind). */
  size?: string;
  /** bust: cabeza y hombros · full: completo, para Tocar libre donde sí baila. */
  view?: 'full' | 'bust';
  dance?: boolean;
};

export function MiniBit({ className = '', size = 'size-16', view = 'bust', dance }: MiniBitProps) {
  const visible = useSettingsStore((state) => state.miniBit);
  const setMiniBit = useSettingsStore((state) => state.setMiniBit);
  const level = useBitLevel();
  // Esconderlo con CSS no bastaba: three.js se descargaba y dibujaba aunque no se viera
  const wide = useMedia('(min-width: 640px)');
  if (!wide) return null;

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => setMiniBit(true)}
        title="Mostrar a Bit"
        aria-label="Mostrar a Bit"
        className={`flex size-6 shrink-0 items-center justify-center rounded-full border border-linea hover:border-acento ${className}`}
      >
        <span className="size-2 rounded-full bg-acento shadow-[0_0_8px_var(--color-acento)]" />
      </button>
    );
  }

  // El contenedor lleva la posición: Bit3D ya es `relative` por dentro
  return (
    <div className={`shrink-0 ${className}`}>
      <Bit3D level={level} view={view} intro="none" dance={dance} onClick={() => setMiniBit(false)} title="Clic para esconder a Bit" className={size} />
    </div>
  );
}
