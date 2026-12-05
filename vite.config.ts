import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

// La versión que se ve en Inicio y en el pie sale de package.json (src/version.ts)
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };

// Muestras del piano Salamander (src/audio/piano.ts): se guardan la primera vez que suenan con internet.
const SAMPLES_ORIGIN = 'https://tonejs.github.io';

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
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
        // Lecciones, partituras, cápsulas y el modelo de MP3 a piano también van: la app completa pesa unos 7 MB
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,musicxml,md,bin}'],
        // El visor de partituras y TensorFlow.js pasan de los 2 MB que acepta Workbox por omisión
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/(contenido|modelos|assets)\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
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
