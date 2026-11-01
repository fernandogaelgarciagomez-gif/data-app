// Lo reemplaza Vite con la versión de package.json (vite.config.ts)
declare const __APP_VERSION__: string;

/** Versión mayor y menor, como se muestra en la app: "0.8". */
export const APP_VERSION = __APP_VERSION__.split('.').slice(0, 2).join('.');
