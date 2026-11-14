// Exportar a PDF: la partitura se dibuja en tinta negra sobre hojas tamaño carta y se abre el diálogo de impresión
// del navegador, donde se elige "Guardar como PDF". Así no hace falta otra biblioteca.
import { UserError } from '../errors';

/** Ancho de una hoja carta a 96 ppp, menos los márgenes, en px: OSMD acomoda los compases a este ancho. */
const PAGE_WIDTH_PX = 720;

/** Dibuja la partitura fuera de la pantalla y devuelve sus SVG en tinta negra. */
async function renderForPaper(xml: string): Promise<string[]> {
  const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay');
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-20000px;top:0;width:${PAGE_WIDTH_PX}px;background:#fff`;
  document.body.appendChild(host);
  try {
    const display = new OpenSheetMusicDisplay(host, {
      autoResize: false,
      backend: 'svg',
      drawTitle: true,
      drawComposer: true,
      drawCredits: true,
      drawPartNames: false,
      autoBeam: true,
      defaultColorMusic: '#000000',
      defaultColorLabel: '#000000',
      defaultColorTitle: '#000000',
    });
    await display.load(xml);
    display.render();
    return [...host.querySelectorAll('svg')].map((svg) => {
      // Con viewBox el SVG se escala al ancho de la hoja en lugar de recortarse
      const width = svg.getAttribute('width');
      const height = svg.getAttribute('height');
      if (!svg.getAttribute('viewBox') && width && height) svg.setAttribute('viewBox', `0 0 ${parseFloat(width)} ${parseFloat(height)}`);
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      return svg.outerHTML;
    });
  } finally {
    host.remove();
  }
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Abre el diálogo de impresión con la partitura; el alumno elige "Guardar como PDF". */
export async function printScore(xml: string, title: string): Promise<void> {
  const pages = await renderForPaper(xml);
  const frame = document.createElement('iframe');
  frame.title = 'Partitura para imprimir';
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const view = frame.contentWindow;
  if (!doc || !view) {
    frame.remove();
    throw new UserError('El navegador no dejó preparar la impresión.');
  }
  doc.open();
  doc.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>@page{size:letter;margin:12mm}html,body{margin:0;background:#fff}svg{display:block;width:100%;height:auto}</style></head>
<body>${pages.join('\n')}</body></html>`);
  doc.close();
  // El iframe se quita después de imprimir; si el navegador no avisa, al minuto
  const cleanup = () => frame.remove();
  view.addEventListener('afterprint', () => window.setTimeout(cleanup, 100), { once: true });
  window.setTimeout(cleanup, 60_000);
  view.focus();
  view.print();
}
