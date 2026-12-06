// Imprime bitacora/evidencias/evidencias.html en bitacora/Evidencias_para_pegar_Data_Piano.pdf (carta, a color).
// Uso: node scripts/concurso/evidencias_pdf.mjs   (antes: python -X utf8 scripts/concurso/evidencias.py)
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(join(raiz, 'bitacora', 'evidencias', 'evidencias.html')).href);
await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
const rotas = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
if (rotas.length) console.warn('Imágenes que no cargaron:', rotas);
await page.pdf({ path: join(raiz, 'bitacora', 'Evidencias_para_pegar_Data_Piano.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true });
await browser.close();
console.warn('Listo: bitacora/Evidencias_para_pegar_Data_Piano.pdf');
