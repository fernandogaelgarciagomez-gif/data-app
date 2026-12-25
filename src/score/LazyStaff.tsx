// El pentagrama se dibuja con VexFlow, que con su fuente de música pesa 700 KB: se descarga hasta que un paso trae uno,
// para que las lecciones que empiezan con texto abran sin esperarlo.
import { Suspense, lazy, type ComponentProps } from 'react';

const load = () => import('./StaticStaff');
const Staff = lazy(() => load().then((m) => ({ default: m.StaticStaff })));

/** Lo descarga por adelantado, para que esté listo al llegar al paso. */
export const preloadStaff = () => void load().catch(() => {});

export function StaticStaff(props: ComponentProps<typeof Staff>) {
  return (
    <Suspense fallback={<div className="min-h-32" />}>
      <Staff {...props} />
    </Suspense>
  );
}
