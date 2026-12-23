// Una pestaña por sección de la app. Ajustes (engrane) y Mi teclado (indicador de conexión) van a la derecha de la barra.
export const SECTIONS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/lecciones', label: 'Lecciones' },
  { to: '/partituras', label: 'Canciones' },
  { to: '/ejercicios', label: 'Ejercicios' },
  { to: '/metronomo', label: 'Metrónomo' },
  { to: '/progreso', label: 'Progreso' },
];

/** En un celular van abajo las cuatro que más se usan, con un signo; las demás, en «Más». */
const ICONS: Record<string, string> = { '/': '⌂', '/lecciones': '✎', '/partituras': '♫', '/ejercicios': '♩' };
export const BOTTOM_SECTIONS = SECTIONS.filter((item) => item.to in ICONS).map((item) => ({ ...item, icon: ICONS[item.to] }));
export const MORE_SECTIONS = SECTIONS.filter((item) => !(item.to in ICONS));

/** Secciones sin pestaña: se abren desde los botones de la derecha de la barra. */
const OTHER_SECTIONS = [
  { to: '/ajustes', label: 'Ajustes' },
  { to: '/conexion', label: 'Mi teclado' },
  { to: '/exposicion', label: 'Exposición' },
];

/** Las vistas de Herramientas y Tocar libre, que antes eran pestañas, y dónde quedaron ahora. */
const OLD_VIEWS: Record<string, string> = {
  acordes: '/ejercicios?vista=acordes',
  oido: '/ejercicios?vista=oido',
  lectura: '/ejercicios?vista=lectura',
  escalas: '/ejercicios?vista=escalas',
  ritmo: '/ejercicios?vista=ritmo',
  componer: '/partituras?vista=grabar',
  mp3: '/partituras?vista=mp3',
  video: '/partituras?vista=video',
};

/** A dónde lleva una dirección vieja de Herramientas (`/herramientas?vista=…`). */
export function oldToolsTarget(view: string | null): string {
  return (view && OLD_VIEWS[view]) || '/ejercicios';
}

// El mismo de index.html: es el de Inicio y el de cualquier dirección que no sea de una sección
const BASE_TITLE = 'Data Piano · Aprende piano';

/** Título de la pestaña del navegador para una dirección de la app: «Canciones · Data Piano». */
export function pageTitle(pathname: string): string {
  const root = `/${pathname.split('/')[1] ?? ''}`;
  const section = [...SECTIONS, ...OTHER_SECTIONS].find((item) => item.to === root);
  return section && root !== '/' ? `${section.label} · Data Piano` : BASE_TITLE;
}
