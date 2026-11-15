// Genera el PDF de impresión del cartel (120 × 90 cm) y una vista previa en PNG a partir de cartel.html.
// Uso: node cartel/generar.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const MM = 96 / 25.4;
const WIDTH = Math.round(1200 * MM);
const HEIGHT = Math.round(900 * MM);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 0.5 });
await page.goto(pathToFileURL(join(here, 'cartel.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);

// Avisa si algún panel se sale de su alto: el texto de más quedaría cortado al imprimir.
const overflow = await page.evaluate(() =>
  [...document.querySelectorAll('.panel')].map((panel, index) => {
    const last = panel.lastElementChild.getBoundingClientRect().bottom;
    return { panel: index + 1, sobraMm: Math.round((document.querySelector('footer').getBoundingClientRect().top - last) / (96 / 25.4)) };
  }),
);
console.warn(overflow);

await page.screenshot({ path: join(here, 'Cartel_Data_Piano_vista.png') });
await page.pdf({ path: join(here, 'Cartel_Data_Piano.pdf'), width: '1200mm', height: '900mm', printBackground: true, pageRanges: '1' });
await browser.close();
