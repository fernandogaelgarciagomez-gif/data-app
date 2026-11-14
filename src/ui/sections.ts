// Una pestaña por sección de la app
export const SECTIONS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/lecciones', label: 'Lecciones' },
  { to: '/partituras', label: 'Partituras' },
  { to: '/libre', label: 'Tocar libre' },
  { to: '/herramientas', label: 'Herramientas' },
  { to: '/metronomo', label: 'Metrónomo' },
  { to: '/progreso', label: 'Progreso' },
  { to: '/conexion', label: 'Mi teclado' },
  { to: '/ajustes', label: 'Ajustes' },
];

// El mismo de index.html: es el de Inicio y el de cualquier dirección que no sea de una sección
const BASE_TITLE = 'Data Piano · Aprende piano';

/** Título de la pestaña del navegador para una dirección de la app: «Partituras · Data Piano». */
export function pageTitle(pathname: string): string {
  const root = `/${pathname.split('/')[1] ?? ''}`;
  const section = SECTIONS.find((item) => item.to === root);
  return section && root !== '/' ? `${section.label} · Data Piano` : BASE_TITLE;
}
