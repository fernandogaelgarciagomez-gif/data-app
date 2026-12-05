// Genera el PDF de la exposición (diapositivas 16:9) a partir de exposicion.html.
// Uso: node exposicion/generar.mjs            → exposicion/Exposicion_Data_Piano.pdf
//      node exposicion/generar.mjs <carpeta>  → además, una vista PNG de cada diapositiva en <carpeta>
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const previews = process.argv[2];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(pathToFileURL(join(here, 'exposicion.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);

// Avisa si algo se sale de su diapositiva: quedaría cortado en el PDF.
const overflow = await page.evaluate(() =>
  [...document.querySelectorAll('.slide')].flatMap((slide, i) => {
    const box = slide.getBoundingClientRect();
    const foot = slide.querySelector('.foot');
    const limit = foot ? foot.getBoundingClientRect().top - 4 : box.bottom;
    const worst = Math.max(...[...slide.querySelectorAll('*')].filter((el) => !el.closest('.foot') && !el.classList.contains('big')).map((el) => el.getBoundingClientRect().bottom));
    return worst > limit ? [{ diapositiva: i + 1, sobra: Math.round(worst - limit) }] : [];
  }),
);
if (overflow.length) console.warn('Se salen de su diapositiva:', overflow);

if (previews) {
  mkdirSync(previews, { recursive: true });
  const slides = await page.$$('.slide');
  for (const [i, slide] of slides.entries()) await slide.screenshot({ path: join(previews, `${String(i + 1).padStart(2, '0')}.png`) });
}

await page.pdf({ path: join(here, 'Exposicion_Data_Piano.pdf'), width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
await browser.close();
console.warn('Listo: exposicion/Exposicion_Data_Piano.pdf');
