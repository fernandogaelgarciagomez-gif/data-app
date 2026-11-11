// Permite importar en Node los .ts del proyecto: rutas relativas sin extensión y @tonejs/midi (CommonJS).
import { registerHooks } from 'node:module';

const shim = new URL('./tonejs-midi-shim.mjs', import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@tonejs/midi' && context.parentURL?.endsWith('.ts')) return { url: shim, shortCircuit: true };
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) {
        for (const ext of ['.ts', '.tsx', '/index.ts']) {
          try {
            return next(specifier + ext, context);
          } catch {}
        }
      }
      throw error;
    }
  },
});
