// Mide el lector de Video a partitura (docs/modulos/13-video-a-partitura.md, «Cómo medir»).
// Para cada video de la carpeta de trabajo: guarda sus cuadros (una sola vez), lo lee con el lector actual y, si se
// conocen sus notas (los de los manifiestos), lo califica nota por nota.
//
//   pnpm video:medir                 todos los manifiestos y los videos reales de la carpeta de trabajo
//   pnpm video:medir clasico halo    solo los videos cuyo nombre contiene alguna de esas palabras
//
// Carpeta de trabajo (TRABAJO): referencias/video/medicion, que no se sube al repositorio.
//   videos/<id>.webm y manifiesto*.json   los genera scripts/video/generar.cjs (notas conocidas)
//   reales/<nombre>.mp4|webm              videos de verdad, sin notas de referencia: se mide cobertura y precisión
//   cuadros/<id>/                         los cuadros de cada video (volcar.cjs); pesan, se pueden borrar
//   lecturas/<id>.json y .txt             lo que leyó el lector
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const work = process.env.TRABAJO ?? join(here, '../../referencias/video/medicion');
const only = process.argv.slice(2);
const wanted = (id) => only.length === 0 || only.some((word) => id.includes(word));
const hooks = ['--import', 'file:///' + join(here, 'ts-hooks.mjs').replaceAll('\\', '/')];

function run(args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { env: { ...process.env, TRABAJO: work, NODE_NO_WARNINGS: '1', ...env } });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('close', () => resolve(output));
  });
}

async function pool(items, size, task) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await task(item);
  }));
}

if (!existsSync(work)) {
  console.error(`No existe ${work}. Genera los videos con: node scripts/video/generar.cjs (y SET=2 … SET=7).`);
  process.exit(1);
}
const manifests = readdirSync(work).filter((name) => /^manifiesto\d*\.json$/.test(name)).sort();
const videos = [];
for (const name of manifests) for (const item of JSON.parse(readFileSync(join(work, name), 'utf8'))) if (wanted(item.id)) videos.push({ id: item.id, file: join(work, 'videos', item.id + '.webm') });
const realDir = join(work, 'reales');
const reals = existsSync(realDir) ? readdirSync(realDir).filter((name) => /\.(mp4|webm|mov|m4v)$/i.test(name)).map((name) => ({ id: 'real-' + name.replace(/\.[^.]+$/, ''), file: join(realDir, name) })).filter(({ id }) => wanted(id)) : [];
mkdirSync(join(work, 'lecturas'), { recursive: true });

// 1. Cuadros (en el navegador; pocos a la vez)
const missing = [...videos, ...reals].filter(({ id }) => !existsSync(join(work, 'cuadros', id, 'info.json')));
if (missing.length) console.log(`Guardando los cuadros de ${missing.length} video(s)…`);
await pool(missing, 4, async ({ id, file }) => {
  await run([join(here, 'volcar.cjs'), file, join(work, 'cuadros', id)]);
  if (!existsSync(join(work, 'cuadros', id, 'info.json'))) console.log(`  ${id}: no se pudieron guardar sus cuadros`);
});

// 2. Lectura (en Node, con el mismo código de la app)
const size = Math.max(2, Math.min(8, cpus().length));
console.log(`Leyendo ${videos.length + reals.length} video(s), ${size} a la vez…`);
await pool([...videos, ...reals], size, async ({ id }) => {
  const frames = join(work, 'cuadros', id);
  if (!existsSync(join(frames, 'info.json'))) return;
  const out = join(work, 'lecturas', 'tmp-' + id);
  const text = await run([...hooks, join(here, 'leer.mts'), frames, '--sal', out]);
  writeFileSync(join(work, 'lecturas', id + '.txt'), text);
  if (existsSync(join(out, 'notas.json'))) copyFileSync(join(out, 'notas.json'), join(work, 'lecturas', id + '.json'));
  rmSync(out, { recursive: true, force: true });
});

// 3. Calificación
for (const name of manifests) {
  const text = await run([...hooks, join(here, 'calificar.mts')], { MANIFIESTO: name, SALIDA: 'lecturas' });
  const lines = text.split('\n');
  const rows = lines.filter((line) => /--(facil|densa)/.test(line));
  if (rows.length === 0) continue;
  console.log(`\n== ${name}`);
  console.log(lines.find((line) => line.startsWith('video')) ?? '');
  for (const row of rows) console.log(row);
  console.log(lines.find((line) => line.startsWith('todos')) ?? '');
}
if (reals.length) console.log('\n== Videos reales (sin notas de referencia: cobertura y precisión contra los bloques vistos)');
for (const { id } of reals) {
  const file = join(work, 'lecturas', id + '.txt');
  if (existsSync(file)) console.log(readFileSync(file, 'utf8').split('\n').slice(0, 2).map((line) => line.replace(work, '')).join('\n'));
}
