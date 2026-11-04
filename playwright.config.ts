import { defineConfig, devices } from '@playwright/test';

const PORT = 4183;

// Pruebas de interfaz (docs/10-pruebas.md) contra la versión de producción, compilada aparte para no tocar dist/.
// El servidor de partituras se simula en cada prueba: esta URL nunca llega a la red.
export default defineConfig({
  testDir: 'e2e',
  outputDir: '.playwright/resultados',
  // Sin tarjeta gráfica, Bit 3D hace lenta cada pantalla; una lección completa pasa de los 30 s por omisión
  timeout: 120_000,
  // Con dos navegadores a la vez sin tarjeta gráfica, abrir una pantalla puede pasar de los 5 s por omisión
  expect: { timeout: 15_000 },
  workers: 2,
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1366, height: 768 },
    locale: 'es-MX',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'app', testIgnore: '**/*-content.spec.ts' },
    // Recorre todo el contenido y tarda: aparte, con pnpm e2e:contenido
    { name: 'contenido', testMatch: '**/*-content.spec.ts' },
  ],
  webServer: {
    command: `pnpm exec vite build --outDir .playwright/dist --emptyOutDir && pnpm exec vite preview --outDir .playwright/dist --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    timeout: 180_000,
    env: { VITE_SERVIDOR_URL: 'http://omr.prueba' },
  },
});
