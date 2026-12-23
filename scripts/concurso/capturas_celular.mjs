// Capturas 20 (Efectos) y 21 (en un celular) del manual de usuario. Desde la raíz, con la app ya compilada (pnpm build):
// node scripts/concurso/capturas_celular.mjs
import { chromium } from '@playwright/test';
import { preview } from 'vite';
const server = await preview({ configFile: false, build: { outDir: 'dist' }, preview: { port: 4198, strictPort: true } });
const b = await chromium.launch(); const base = 'http://localhost:4198';
try {
  const d = await (await b.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' })).newPage();
  await d.goto(base + '/ajustes?vista=pantalla'); await d.getByRole('button', { name: 'Ligeros' }).waitFor(); await d.waitForTimeout(1500); await d.screenshot({ path: 'manuales/capturas/20-efectos.png' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, serviceWorkers: 'block' }); const shots = [];
  for (const path of ['/', '/lecciones/u01-l01', '/partituras', '/ejercicios?vista=libre']) { const p = await ctx.newPage(); await p.goto(base + path); await p.waitForTimeout(3500);
    if (path.includes('libre')) { for (const m of [60, 64, 67]) { const k = await p.locator(`[role=group] [data-midi="${m}"]`).boundingBox(); await p.mouse.click(k.x + k.width / 2, k.y + k.height - 8); await p.waitForTimeout(200); } await p.waitForTimeout(9000); }
    shots.push((await p.screenshot()).toString('base64')); await p.close(); }
  const page = await (await b.newContext({ viewport: { width: 1640, height: 820 } })).newPage();
  await page.setContent(`<body style="margin:0;background:#fff;display:flex;gap:20px;padding:20px 10px;box-sizing:border-box;justify-content:center">${shots.map(s => `<img src="data:image/png;base64,${s}" style="height:780px;border-radius:24px">`).join('')}</body>`);
  await page.waitForTimeout(300); await page.screenshot({ path: 'manuales/capturas/21-celular.png' });
} finally { await b.close(); await server.close(); } process.exit(0);
