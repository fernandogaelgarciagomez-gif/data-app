import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import { readFileSync, readdirSync } from 'node:fs';

// La versión que se ve en Inicio y en el pie sale de package.json (src/version.ts)
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };

// Muestras del piano Salamander (src/audio/piano.ts): se guardan la primera vez que suenan con internet.
const SAMPLES_ORIGIN = 'https://tonejs.github.io';

/**
 * MP3 a piano pesa 2 MB que casi nadie usa el primer día: no se guarda con la app. Este complemento anota en
 * `mp3-a-piano.json` qué archivos lo forman en esta versión, para guardarlos al usarlo o desde Ajustes (src/pwa/offline.ts).
 */
const MODEL_DIR = 'modelos/basic-pitch';
function mp3Files(): Plugin {
  return {
    name: 'mp3-a-piano',
    apply: 'build',
    generateBundle(_, bundle) {
      const engine = Object.keys(bundle).filter((name) => /(^|\/)basicPitch-[^/]*\.js$/.test(name));
      if (engine.length !== 1) this.error(`Se esperaba un solo archivo basicPitch-*.js y hay ${engine.length}: revisa src/mp3/basicPitch.ts`);
      const model = readdirSync(new URL(`./public/${MODEL_DIR}`, import.meta.url)).filter((name) => !name.endsWith('.md'));
      const files = [...engine, ...model.map((name) => `${MODEL_DIR}/${name}`)].map((name) => `/${name}`);
      this.emitFile({ type: 'asset', fileName: 'mp3-a-piano.json', source: JSON.stringify(files) });
    },
  };
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    mp3Files(),
    // App instalable y sin internet (docs/03-arquitectura.md): todo lo de la app se guarda al instalar el service worker.
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icono.svg'],
      manifest: {
        name: 'Data Piano · Aprende piano',
        short_name: 'Data Piano',
        description: 'Aprende piano desde cero con tu teclado. De costo bajo o mínimo y en español.',
        lang: 'es-MX',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#08050f',
        theme_color: '#08050f',
        icons: [
          { src: '/iconos/192.png', sizes: '192x192', type: 'image/png' },
          { src: '/iconos/512.png', sizes: '512x512', type: 'image/png' },
          { src: '/iconos/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icono.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // Lecciones, partituras y cápsulas también van: unos 5 MB. Lo que no: MP3 a piano y las letras de otros alfabetos
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,musicxml,md}'],
        globIgnores: ['**/basicPitch-*.js', 'modelos/**', '**/*-{cyrillic,greek,vietnamese}*.woff2'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/(contenido|modelos|assets)\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Lo guarda src/pwa/offline.ts con el mismo nombre de caché; aquí solo se entrega
            urlPattern: ({ url, sameOrigin }) => sameOrigin && (url.pathname.startsWith('/modelos/') || /^\/assets\/basicPitch-.*\.js$/.test(url.pathname)),
            handler: 'CacheFirst',
            options: { cacheName: 'mp3-a-piano', matchOptions: { ignoreVary: true } },
          },
          {
            urlPattern: ({ url }) => url.origin === SAMPLES_ORIGIN && url.pathname.startsWith('/audio/salamander/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'piano-salamander',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 40 },
            },
          },
        ],
      },
    }),
  ],
  server: { port: 5173 },
  test: {
    // Casi todas las pruebas son de lógica pura: las que necesitan navegador lo piden con @vitest-environment jsdom
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
