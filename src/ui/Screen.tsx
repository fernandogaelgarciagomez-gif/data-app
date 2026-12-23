import type { ReactNode } from 'react';
import { FitBox } from './FitBox';

type ScreenProps = {
  /** La etiqueta pequeña sobre el título. */
  label?: string;
  title: ReactNode;
  description?: ReactNode;
  /** Botones a la derecha del título. */
  actions?: ReactNode;
  /**
   * fit: el contenido se achica un poco para caber (FitBox). fill: el contenido recibe el alto que sobra y él decide
   * qué se desplaza por dentro (listas largas, pestañas con su propio FitBox).
   */
  layout?: 'fit' | 'fill';
  children: ReactNode;
};

/** Marco de cada pantalla: título en una franja delgada y el contenido en lo que queda de la ventana, sin scroll de página. */
export function Screen({ label, title, description, actions, layout = 'fit', children }: ScreenProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 celular:gap-2">
      <header className="flex shrink-0 flex-wrap items-end gap-x-6 gap-y-1">
        <div className="min-w-0 acostado:sr-only">
          {label && <p className="etiqueta mb-1 celular:hidden">{label}</p>}
          <h1 className="texto-neon font-titulo text-3xl font-bold celular:text-2xl">{title}</h1>
        </div>
        {description && <p className="max-w-3xl flex-[1_1_20rem] pb-1 text-sm text-texto-2 celular:hidden">{description}</p>}
        {actions && <div className="ml-auto flex flex-wrap items-center gap-2 pb-0.5">{actions}</div>}
      </header>
      {layout === 'fit' ? <FitBox>{children}</FitBox> : <div className="flex min-h-0 flex-1 flex-col">{children}</div>}
    </div>
  );
}
