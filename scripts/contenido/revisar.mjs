// Revisa las lecciones contra la guía de redacción y genera el guion legible.
// Uso: node revisar.mjs <carpeta-contenido> <archivo-guion.md>
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [dir, salida] = process.argv.slice(2);
const leer = (p) => readFileSync(join(dir, p), 'utf8');
const unidades = JSON.parse(leer('unidades.json'));
const problemas = [];
const imagenes = new Set(), videos = new Set();
// Nota, nota sin octava, silencio (r) o cualquier tecla (*); figura opcional. # sostenido, b bemol, n becuadro.
const NOTA = /^(\*|r|[A-G][#bn]?(-?\d)?)(\/(w|h|q|8)\.?)?$/;
const PROHIBIDAS = /\b(f[aá]cil|simple|sencill[oa])\b/i;

const palabras = (t) => t.replace(/\*\*/g, '').split(/\s+/).filter(Boolean);
const frases = (t) => t.replace(/\*\*/g, '').split(/(?<=[.!?…])\s+/).filter(Boolean);
function revisarTexto(id, t, { max = 60 } = {}) {
  if (palabras(t).length > max) problemas.push(`${id}: ${palabras(t).length} palabras (máx. ${max})`);
  for (const f of frases(t)) if (palabras(f).length >= 15) problemas.push(`${id}: frase de ${palabras(f).length} palabras: "${f}"`);
  if (/[()]/.test(t)) problemas.push(`${id}: tiene paréntesis`);
  if (PROHIBIDAS.test(t)) problemas.push(`${id}: palabra prohibida`);
}
function revisarNotas(id, lista = []) {
  for (const n of lista) if (!NOTA.test(n)) problemas.push(`${id}: nota inválida ${n}`);
}

const NOMBRES = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const SIGNOS = { '#': '♯', b: '♭', n: '♮' };
const FIGURA = { w: 'redonda', h: 'blanca', q: 'negra', 8: 'corchea' };
const es = (n) => {
  if (n === '*') return 'cualquier tecla';
  const [nota, fig] = n.split('/');
  if (nota === 'r') return `silencio de ${FIGURA[fig?.[0] ?? 'q']}`;
  return nota.replace(/^([A-G])([#bn]?)(-?\d?)$/, (_, l, s, o) => `${NOMBRES[l]}${SIGNOS[s] ?? ''}${o}`);
};
const lista = (a) => a.map(es).join(', ');

const numeros = unidades.filter((u) => !u.extra).map((u) => u.id);
const titulo = (numeros.length === 1 ? `Unidad ${numeros[0]}` : `Unidades ${numeros.slice(0, -1).join(', ')} y ${numeros.at(-1)}`) + (unidades.some((u) => u.extra) ? ' y unidad extra' : '');
const md = [`# Guion de revisión · ${titulo}`, '',
  '> Generado con `pnpm contenido:revisar` desde `public/contenido/lecciones/*.json`. Para probar las lecciones en el teclado y para la revisión del maestro.',
  '> Si cambias algo, cámbialo en el JSON: este archivo se vuelve a generar.', ''];

let total = 0;
// La cadena de "desbloquea" va por la ruta principal; cada unidad extra tiene la suya
const ids = unidades.filter((u) => !u.extra).flatMap((u) => u.lecciones);
for (const u of unidades) {
  md.push(`## ${u.extra ? `Unidad extra (se abre al terminar la Unidad ${u.despuesDe})` : `Unidad ${u.id}`} · ${u.titulo}`, '');
  for (const lid of u.lecciones) {
    const L = JSON.parse(leer(`lecciones/${lid}.json`));
    if (L.id !== lid) problemas.push(`${lid}: id distinto (${L.id})`);
    const cadena = u.extra ? u.lecciones : ids;
    const sig = cadena[cadena.indexOf(lid) + 1];
    if (sig && L.desbloquea !== sig) problemas.push(`${lid}: desbloquea ${L.desbloquea}, se esperaba ${sig}`);
    total += L.duracionMin;
    md.push(`### ${lid} · ${L.titulo} (${L.duracionMin} min)`, '', `**Objetivos:** ${L.objetivos.join('; ')}.`, '');
    L.pasos.forEach((p, i) => {
      const id = `${lid} paso ${i + 1}`;
      const rep = p.repaso ? ' *(repaso)*' : '';
      const extra = [];
      switch (p.tipo) {
        case 'explicacion':
          revisarTexto(id, p.texto);
          if (p.imagen) { imagenes.add(p.imagen); extra.push(`imagen: ${p.imagen}`); }
          if (p.video) { videos.add(p.video); extra.push(`video: ${p.video}`); }
          if (p.metronomo) extra.push(`metrónomo a ${p.metronomo}`);
          md.push(`${i + 1}. **Bit:** ${p.texto}${extra.length ? ` _[${extra.join(' · ')}]_` : ''}`);
          break;
        case 'pruebalo': {
          revisarTexto(id, p.instruccion);
          if (p.pista) revisarTexto(id + ' pista', p.pista);
          const modos = ['esperado', 'algunaDe', 'todas', 'acorde'].filter((k) => p[k]);
          if (modos.length !== 1) problemas.push(`${id}: necesita exactamente uno de esperado/algunaDe/todas/acorde`);
          revisarNotas(id, [...(p.esperado ?? []), ...(p.algunaDe ?? []), ...(p.todas ?? []), ...(p.acorde ?? []), ...(p.rango ?? []), ...(p.pentagrama?.notas ?? [])]);
          const que = p.esperado ? `en orden: ${lista(p.esperado)}` : p.acorde ? `juntas: ${lista(p.acorde)}` : p.algunaDe ? (p.algunaDe[0] === '*' ? 'cualquier tecla' : `cualquiera de: ${lista(p.algunaDe)}`) : `todas las teclas: ${lista(p.todas)}`;
          if (p.rango) extra.push(`solo entre ${lista(p.rango)}`);
          if (p.fuerza) extra.push(`fuerza ${p.fuerza}`);
          if (p.pentagrama) extra.push(`pentagrama en clave ${p.pentagrama.clave}: ${lista(p.pentagrama.notas)}`);
          md.push(`${i + 1}. **Pruébalo${rep}:** ${p.instruccion} → _${que}${extra.length ? ` · ${extra.join(' · ')}` : ''}_${p.pista ? `  \n   Pista: ${p.pista}` : ''}`);
          break;
        }
        case 'quiz':
          revisarTexto(id, p.pregunta);
          if (!(p.correcta >= 0 && p.correcta < p.opciones.length)) problemas.push(`${id}: respuesta correcta fuera de rango`);
          revisarNotas(id, p.pentagrama?.notas);
          md.push(`${i + 1}. **Quiz:** ${p.pregunta}${p.pentagrama ? ` _[pentagrama, clave ${p.pentagrama.clave}: ${lista(p.pentagrama.notas)}]_` : ''} → ${p.opciones.map((o, j) => j === p.correcta ? `**${o}** ✓` : o).join(' / ')}`);
          break;
        case 'ejercicio': case 'cancion': case 'ritmo':
          if (!existsSync(join(dir, 'partituras', p.partitura))) problemas.push(`${id}: falta partituras/${p.partitura}`);
          md.push(`${i + 1}. **${p.tipo === 'cancion' ? 'Canción' : p.tipo === 'ritmo' ? 'Ritmo' : 'Ejercicio'}:** \`${p.partitura}\` a ${p.tempo} BPM${p.modo ? `, modo ${p.modo}` : ''}${p.tecla ? `, con la tecla ${es(p.tecla)}` : ''}${p.manos ? `, mano ${p.manos}` : ''}, mínimo ${p.minimo ?? 80} %${p.opcional ? ', se puede saltar' : ''}`);
          break;
        case 'lectura':
          revisarNotas(id, p.rango);
          md.push(`${i + 1}. **${p.titulo ?? 'Lectura'}:** ${p.clave === 'ninguna' ? 'Bit dice un nombre de nota y la buscas en cualquier octava' : `notas al azar en clave de ${p.clave}`}, de ${lista(p.rango)}; ${p.aciertos} aciertos seguidos`);
          break;
        case 'oido':
          if (!p.opciones?.length || !(p.rondas > 0)) problemas.push(`${id}: el paso de oído necesita opciones y rondas`);
          md.push(`${i + 1}. **${p.titulo ?? 'Oído'}:** la app toca un intervalo y el alumno elige entre ${p.opciones.join(', ')}; ${p.rondas} rondas, mínimo ${p.aciertos ?? Math.ceil(p.rondas * 0.8)} aciertos`);
          break;
        case 'capsula': {
          if (!existsSync(join(dir, p.markdown))) { problemas.push(`${id}: falta ${p.markdown}`); break; }
          const texto = leer(p.markdown).replace(/^#.*\n/, '');
          const n = palabras(texto.replace(/[*_]/g, '')).length;
          if (n < 150 || n > 250) problemas.push(`${p.markdown}: ${n} palabras (150–250)`);
          if (PROHIBIDAS.test(texto)) problemas.push(`${p.markdown}: palabra prohibida`);
          md.push(`${i + 1}. **Cápsula:** \`${p.markdown}\` (${n} palabras)`);
          break;
        }
        default: problemas.push(`${id}: tipo desconocido ${p.tipo}`);
      }
    });
    md.push('');
  }
}

// Las imágenes se dibujan en el código (src/lessons/images/): se buscan sus nombres ahí
const carpetaImagenes = join(dirname(fileURLToPath(import.meta.url)), '../../src/lessons/images');
const dibujadas = new Set(
  readdirSync(carpetaImagenes)
    .filter((f) => f.endsWith('.tsx'))
    .flatMap((f) => [...readFileSync(join(carpetaImagenes, f), 'utf8').matchAll(/'([a-z0-9-]+\.svg)':/g)].map((m) => m[1])),
);
const faltan = [...imagenes].filter((x) => !dibujadas.has(x));
faltan.forEach((x) => problemas.push(`imagen sin dibujar: ${x}`));

md.push('## Material pendiente', '',
  `**Imágenes:** ${imagenes.size - faltan.length} de ${imagenes.size} dibujadas en \`src/lessons/images/\`; se revisan todas juntas en la app, en \`/imagenes\`.`, '',
  ...(faltan.length ? ['Faltan:', '', ...faltan.map((x) => `- [ ] ${x}`), ''] : []),
  `**Videos de manos** (\`public/contenido/videos/\`, de la lista de \`modulos/11-mascota-y-narracion.md\`). Todavía no existen; mientras falten, la app muestra el texto sin video:`, '', ...[...videos].map((x) => `- [ ] ${x}`), '',
  '## Checklist de prueba', '',
  ...unidades.map((u) => `- [ ] Fer probó ${u.extra ? 'la unidad extra' : `la Unidad ${u.id}`} en el teclado como alumno y anotó dudas.`),
  '- [ ] Las partituras abren bien en MuseScore 4.',
  '- [ ] Revisión del maestro de música.', '');

mkdirSync(dirname(salida), { recursive: true });
writeFileSync(salida, md.join('\n'), 'utf8');
console.log(`Lecciones: ${unidades.flatMap((u) => u.lecciones).length} · minutos totales: ${total} · imágenes: ${imagenes.size - faltan.length}/${imagenes.size} dibujadas · videos: ${videos.size}`);
console.log(problemas.length ? `PROBLEMAS (${problemas.length}):\n- ${problemas.join('\n- ')}` : 'Sin problemas.');
