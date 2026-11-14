// Revisa que la documentación no se haya quedado atrás del código (docs/10-pruebas.md, "Documentación").
// Uso: pnpm docs:revisar
//
// 1. Rutas: cada archivo o carpeta del proyecto que un documento nombra entre comillas invertidas existe.
// 2. Comandos: cada `pnpm algo` que se menciona existe en package.json.
// 3. Cifras: lecciones, partituras, cápsulas, imágenes, pruebas y versión coinciden con lo que hay hoy.
//    Los documentos que son bitácora (decisiones, backlog, plan) cuentan lo que pasó en su fecha: ahí no se revisan cifras.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const list = (dir, test) => readdirSync(join(ROOT, dir), { recursive: true }).map(String).filter((name) => test.test(name));

const DOCS = [
  'README.md',
  'servidor/README.md',
  'scripts/video/README.md',
  'public/modelos/basic-pitch/LEEME.md',
  ...list('docs', /\.md$/).map((name) => `docs/${name.replaceAll('\\', '/')}`),
];
/** Bitácoras: sus cifras son de la fecha en que se escribieron. */
const LOGS = /docs\/(08-plan-de-trabajo|14-decisiones|18-backlog)\.md$/;
/** Carpetas del proyecto: una ruta entre comillas que empieza así tiene que existir. */
const TOP = ['src', 'e2e', 'scripts', 'servidor', 'docs', 'public', 'docker', 'revision', '.github'];
/** Carpetas que no se suben al repositorio o que todavía no existen a propósito. */
const SKIP = /^(referencias|dist|node_modules|\.playwright|\.vitest|supabase)\//;
const PNPM_BUILTIN = new Set(['install', 'add', 'exec', 'dlx', 'view', 'run', 'update', 'remove', 'test']);

const problems = [];
const notes = [];
const pkg = JSON.parse(read('package.json'));

// ── 1 y 2: rutas y comandos ────────────────────────────────────────────────────────────────────────────────────────
function pathExists(doc, raw) {
  // "src/x.ts:12", "docs/10-pruebas.md, sección…" o "../public/contenido/": se queda solo la ruta
  const path = raw.replace(/^\.\.?\//, '').replace(/[:#,].*$/, '').replace(/\/$/, '');
  if (!path || SKIP.test(`${path}/`)) return true;
  const here = dirname(doc);
  return [path, join(here, path), join(here, raw), join('docs', path)].some((candidate) => existsSync(join(ROOT, candidate)));
}

for (const doc of DOCS) {
  const lines = read(doc).split('\n');
  let fenced = false;
  lines.forEach((line, index) => {
    if (line.startsWith('```')) fenced = !fenced;
    const where = `${doc}:${index + 1}`;

    for (const [, code] of fenced ? [] : line.matchAll(/`([^`]+)`/g)) {
      // Ejemplos, comodines y rutas de la app ("/partituras/:id") no son archivos
      if (/[*<>{}…\s|$=]|\.\.\.|^\/|^https?:/.test(code)) continue;
      const first = code.replace(/^\.\.?\//, '').split('/')[0];
      const isRepoPath = code.includes('/') && TOP.includes(first);
      // "08-plan-de-trabajo.md" o "modulos/03-practica.md": documentos nombrados desde docs/
      const isDoc = /^(modulos\/)?\d\d-[\w-]+\.md$/.test(code);
      // En una bitácora una ruta puede ser de algo que ya se quitó
      if ((isRepoPath || isDoc) && !LOGS.test(doc) && !pathExists(doc, code)) problems.push(`${where}: no existe \`${code}\``);
    }

    // Solo dentro de código: en prosa, "pnpm" puede ir seguido de cualquier palabra. "pnpm contenido:*" es una familia.
    const code = fenced ? line : [...line.matchAll(/`([^`]+)`/g)].map((match) => match[1]).join('\n');
    for (const [, script] of code.matchAll(/(?<![=\w-])pnpm ([a-z][\w:-]*)/g)) {
      if (script.endsWith(':')) continue;
      if (!PNPM_BUILTIN.has(script) && !(script in pkg.scripts)) problems.push(`${where}: \`pnpm ${script}\` no está en package.json`);
    }
  });
}

// ── 3: cifras ─────────────────────────────────────────────────────────────────────────────────────────────────────
const units = JSON.parse(read('public/contenido/unidades.json'));
const lessonIds = units.flatMap((unit) => unit.lecciones);
const images = new Set();
for (const id of lessonIds) {
  for (const step of JSON.parse(read(`public/contenido/lecciones/${id}.json`)).pasos) if (step.imagen) images.add(step.imagen);
}

function playwrightCount() {
  try {
    const out = execFileSync('pnpm', ['exec', 'playwright', 'test', '--project=app', '--list'], { cwd: ROOT, encoding: 'utf8', shell: true, stdio: ['ignore', 'pipe', 'ignore'] });
    return Number(/Total: (\d+) tests?/.exec(out)?.[1]) || null;
  } catch {
    return null;
  }
}

/** `pnpm verificar` deja aquí el resultado de las pruebas unitarias; sin él, esa cifra no se revisa. */
function vitestCount() {
  const report = join(ROOT, '.vitest/resultado.json');
  if (!existsSync(report)) return { tests: null, files: null };
  const { numTotalTests, testResults } = JSON.parse(readFileSync(report, 'utf8'));
  return { tests: numTotalTests, files: testResults.length };
}

const unit = vitestCount();
const facts = {
  lecciones: lessonIds.length,
  partituras: list('public/contenido/partituras', /\.musicxml$/).length,
  capsulas: list('public/contenido/capsulas', /\.md$/).length,
  imagenes: images.size,
  unitarias: unit.tests,
  archivosDePrueba: unit.files,
  conJsdom: list('src', /\.test\.tsx?$/).filter((name) => read(`src/${name}`).startsWith('// @vitest-environment jsdom')).length,
  interfaz: playwrightCount(),
  servidor: list('servidor/tests', /^test_.*\.py$/).reduce((sum, name) => sum + (read(`servidor/tests/${name}`).match(/^def test_/gm)?.length ?? 0), 0),
  version: pkg.version.split('.').slice(0, 2).join('.'),
};
if (facts.unitarias === null) notes.push('pruebas unitarias sin revisar: corre `pnpm verificar` (o `pnpm test`) para contarlas');
if (facts.interfaz === null) notes.push('pruebas de interfaz sin revisar: no se pudo listar con Playwright');

/** Cada frase con una cifra que debe seguir al código. El primer grupo es el número. */
const CLAIMS = [
  [/\blas (\d+) lecciones\b/g, 'lecciones'],
  [/\((\d+) lecciones, \d+ partituras y \d+ cápsulas\)/g, 'lecciones'],
  [/\blas (\d+) partituras\b/g, 'partituras'],
  [/\(\d+ lecciones, (\d+) partituras y \d+ cápsulas\)/g, 'partituras'],
  [/\(\d+ lecciones, \d+ partituras y (\d+) cápsulas\)/g, 'capsulas'],
  [/\blas (\d+) imágenes\b/g, 'imagenes'],
  [/\b(\d+) imágenes (?:dibujadas|de las lecciones)\b/g, 'imagenes'],
  [/\b(\d+) pruebas unitarias\b/g, 'unitarias'],
  [/pruebas unitarias\*{0,2} en (\d+) archivos\b/g, 'archivosDePrueba'],
  [/\blos (\d+) archivos que lo piden\b/g, 'conJsdom'],
  [/\b(\d+) (?:pruebas )?de interfaz\b/g, 'interfaz'],
  [/`pnpm e2e`[^.]*?\*\*(\d+) de \d+\*\*/g, 'interfaz'],
  [/\b(\d+) (?:pruebas )?del servidor\b/g, 'servidor'],
  [/`servidor\/tests\/`, (\d+) pruebas\b/g, 'servidor'],
  [/\(v(\d+\.\d+)\)/g, 'version'],
];

for (const doc of DOCS.filter((name) => !LOGS.test(name))) {
  read(doc).split('\n').forEach((line, index) => {
    for (const [pattern, fact] of CLAIMS) {
      for (const match of line.matchAll(pattern)) {
        const real = facts[fact];
        if (real !== null && String(real) !== match[1]) problems.push(`${doc}:${index + 1}: dice "${match[0]}" y hoy son ${real}`);
      }
    }
  });
}

// ── 4: el índice de docs/README.md nombra todos los documentos ────────────────────────────────────────────────────
const index = read('docs/README.md');
for (const doc of DOCS.filter((name) => name.startsWith('docs/') && name !== 'docs/README.md')) {
  const name = relative('docs', doc).replaceAll('\\', '/');
  if (!index.includes(`\`${name}\``)) problems.push(`docs/README.md: falta \`${name}\` en el índice`);
}

const summary = Object.entries(facts).map(([name, value]) => `${name} ${value ?? '—'}`).join(' · ');
console.log(`Documentos: ${DOCS.length} · ${summary}`);
for (const note of notes) console.log(`Nota: ${note}`);
console.log(problems.length ? `PROBLEMAS (${problems.length}):\n- ${problems.join('\n- ')}` : 'Sin problemas.');
process.exit(problems.length ? 1 : 0);
